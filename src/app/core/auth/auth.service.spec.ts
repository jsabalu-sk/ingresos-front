import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Observable, Subject, of, throwError } from 'rxjs';
import { APP_CONFIG } from '@core/config/app-config.token';
import { AppConfig } from '@core/config/app-config.model';
import { AuthToken, LoginResult, User } from '@core/models';
import { CompanyService } from '@core/tenant/company.service';
import { CompanyRepository } from '@core/tenant/data/company.repository';
import { AccountRecoveryRepository } from './data/account-recovery.repository';
import { AuthRepository } from './data/auth.repository';
import { AuthService } from './auth.service';
import { SessionChannelService, SessionMessage } from './session-channel.service';

const CONFIG: AppConfig = {
  production: false,
  appName: 'Test',
  apiUrl: '/api',
  enforceRoles: true,
  tenantHeader: 'X-Tenant-Id',
  googleClientId: 'test-client-id',
  refreshInCookie: false,
  defaultTheme: { primaryColor: '#000000' },
  defaultLocale: 'es-PE',
  defaultCurrency: 'PEN',
};

const USER: User = { id: '1', nombre: 'Ana Pérez', email: 'ana@x.com', roles: [] };

class FakeAuthRepository implements Pick<AuthRepository, keyof AuthRepository> {
  refreshResult: Observable<AuthToken> = of({ token: 'nuevo', expiresIn: 600 });
  refreshCalls = 0;
  logoutCalls = 0;
  login(): Observable<LoginResult> {
    return of({ token: 'inicial', refreshToken: 'r1', expiresIn: 60, usuario: USER });
  }
  loginWithGoogle(): Observable<LoginResult> {
    return of({ token: 'google', refreshToken: 'r2', expiresIn: 60, usuario: USER });
  }
  linkGoogle(): Observable<void> {
    return of(undefined);
  }
  googleStatus(): Observable<boolean> {
    return of(false);
  }
  me(): Observable<User> {
    return of({ id: '', nombre: '', email: '', roles: [] });
  }
  refresh(): Observable<AuthToken> {
    this.refreshCalls++;
    return this.refreshResult;
  }
  logout(): Observable<void> {
    this.logoutCalls++;
    return of(undefined);
  }
}

/** Pestañas simuladas: guarda lo enviado, permite recibir avisos y renueva sin esperar turno. */
class FakeSessionChannel {
  readonly sent: SessionMessage[] = [];
  private listener: ((message: SessionMessage) => void) | null = null;
  post(message: SessionMessage): void {
    this.sent.push(message);
  }
  listen(listener: (message: SessionMessage) => void): void {
    this.listener = listener;
  }
  receive(message: SessionMessage): void {
    this.listener?.(message);
  }
  exclusiveRefresh<T>(work: () => Observable<T>): Observable<T> {
    return work();
  }
}

describe('AuthService', () => {
  let service: AuthService;
  let repo: FakeAuthRepository;
  let tabs: FakeSessionChannel;

  beforeEach(() => {
    localStorage.clear();
    repo = new FakeAuthRepository();
    tabs = new FakeSessionChannel();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        { provide: APP_CONFIG, useValue: CONFIG },
        { provide: AuthRepository, useValue: repo },
        { provide: AccountRecoveryRepository, useValue: {} },
        { provide: CompanyRepository, useValue: {} },
        { provide: SessionChannelService, useValue: tabs },
      ],
    });
    TestBed.inject(CompanyService).select({ id: '5', nombre: 'Demo' } as never);
    service = TestBed.inject(AuthService);
    service.login({ email: 'ana@x.com', password: 'x' }).subscribe();
  });

  it('refresh cambia el token y el vencimiento, y conserva usuario y refresco', () => {
    const before = service.expiresAt() ?? 0;
    service.refresh().subscribe();
    expect(service.token()).toBe('nuevo');
    expect(service.user()).toEqual(USER);
    expect(service.canRefresh()).toBe(true);
    expect(service.expiresAt() ?? 0).toBeGreaterThan(before);
  });

  it('refresh fallido deja la sesión como estaba', () => {
    repo.refreshResult = throwError(() => ({ status: 401, message: 'x' }));
    service.refresh().subscribe({ error: () => undefined });
    expect(service.token()).toBe('inicial');
  });

  it('renovaciones simultáneas comparten una sola petición', () => {
    const response = new Subject<AuthToken>();
    repo.refreshResult = response;
    service.refresh().subscribe();
    service.refresh().subscribe();
    response.next({ token: 'nuevo', refreshToken: 'r9', expiresIn: 900 });
    response.complete();
    expect(repo.refreshCalls).toBe(1);
    expect(service.token()).toBe('nuevo');
  });

  it('restoreSession renueva si el token está por vencer', () => {
    // El login de prueba dura 60 s, dentro del margen de renovación.
    service.restoreSession().subscribe();
    expect(repo.refreshCalls).toBe(1);
    expect(service.token()).toBe('nuevo');
  });

  it('restoreSession borra la sesión si el backend rechaza la renovación', () => {
    repo.refreshResult = throwError(() => ({ status: 401, message: 'x' }));
    service.restoreSession().subscribe();
    expect(service.isAuthenticated()).toBe(false);
  });

  it('restoreSession conserva la sesión si falla la red', () => {
    repo.refreshResult = throwError(() => ({ status: 0, message: 'sin conexión' }));
    service.restoreSession().subscribe();
    expect(service.token()).toBe('inicial');
  });

  it('/auth/me sin datos no borra el usuario del login', () => {
    service.loadProfile().subscribe();
    expect(service.user()).toEqual(USER);
  });

  it('logout avisa al backend y borra la sesión', () => {
    service.logout();
    expect(repo.logoutCalls).toBe(1);
    expect(service.isAuthenticated()).toBe(false);
  });

  it('logout espera las tareas previas con la sesión aún abierta y no se repite', () => {
    const task = new Subject<void>();
    service.onBeforeLogout(() => task);
    service.logout();
    service.logout();
    expect(service.isAuthenticated()).toBe(true);
    task.complete();
    expect(service.isAuthenticated()).toBe(false);
    expect(repo.logoutCalls).toBe(1);
  });

  it('logout termina aunque falle una tarea previa', () => {
    service.onBeforeLogout(() => throwError(() => new Error('sin red')));
    service.logout();
    expect(service.isAuthenticated()).toBe(false);
  });

  it('refresh avisa a las demás pestañas con los tokens nuevos', () => {
    service.refresh().subscribe();
    expect(tabs.sent).toEqual([
      { type: 'renewed', session: expect.objectContaining({ token: 'nuevo' }) },
    ]);
  });

  it('si otra pestaña ya renovó (guardado), usa esos tokens sin pedir otros', () => {
    const renewed = {
      usuario: USER,
      token: 'de-otra',
      refreshToken: 'r5',
      expiresAt: Date.now() + 900_000,
    };
    localStorage.setItem('im.session', JSON.stringify(renewed));
    service.refresh().subscribe();
    expect(repo.refreshCalls).toBe(0);
    expect(service.token()).toBe('de-otra');
  });

  it('aplica los tokens renovados que avisa otra pestaña', () => {
    tabs.receive({
      type: 'renewed',
      session: { usuario: USER, token: 'aviso', expiresAt: Date.now() + 900_000 },
    });
    expect(service.token()).toBe('aviso');
  });

  it('ignora la renovación de otra pestaña con otro usuario', () => {
    const other = { ...USER, id: '2' };
    tabs.receive({ type: 'renewed', session: { usuario: other, token: 'ajeno' } });
    expect(service.token()).toBe('inicial');
  });

  it('logout avisa a las demás pestañas', () => {
    service.logout();
    expect(tabs.sent).toEqual([{ type: 'logout' }]);
  });

  it('cierra la sesión cuando otra pestaña cierra sesión, sin volver a avisar', () => {
    tabs.receive({ type: 'logout' });
    expect(service.isAuthenticated()).toBe(false);
    expect(repo.logoutCalls).toBe(0);
    expect(tabs.sent).toEqual([]);
  });
});
