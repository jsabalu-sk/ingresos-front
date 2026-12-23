import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  Observable,
  catchError,
  defaultIfEmpty,
  defer,
  finalize,
  forkJoin,
  map,
  of,
  share,
  tap,
  throwError,
} from 'rxjs';
import { AccessKey, canAccess, roleAllows } from '@core/config/access';
import { APP_CONFIG } from '@core/config/app-config.token';
import { APP_PATHS } from '@core/config/app-paths';
import { FEATURES } from '@core/config/features';
import { ROLES, Role } from '@core/config/roles';
import { SESSION, isTransientError } from '@core/config/session';
import {
  ApiError,
  AuthToken,
  Company,
  LoginCredentials,
  LoginResult,
  Session,
  StoredSession,
  Tenant,
  User,
} from '@core/models';
import { StorageService } from '@core/services/storage.service';
import { CompanyService } from '@core/tenant/company.service';
import { TenantService } from '@core/tenant/tenant.service';
import { AccountRecoveryRepository } from './data/account-recovery.repository';
import { AuthRepository } from './data/auth.repository';
import { SessionChannelService, SessionMessage } from './session-channel.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly repository = inject(AuthRepository);
  private readonly recovery = inject(AccountRecoveryRepository);
  private readonly storage = inject(StorageService);
  private readonly tenants = inject(TenantService);
  private readonly companies = inject(CompanyService);
  private readonly config = inject(APP_CONFIG);
  private readonly router = inject(Router);
  private readonly tabs = inject(SessionChannelService);

  private readonly session = signal<Session | null>(this.initialSession());
  /** Renovación en curso: las llamadas simultáneas comparten la misma petición. */
  private refreshing: Observable<void> | null = null;
  /** Tareas que necesitan el token antes de cerrar la sesión. */
  private readonly beforeLogout = new Set<() => Observable<void>>();
  private closing = false;

  readonly token = computed<string | null>(() => this.session()?.token ?? null);
  readonly user = computed<User | null>(() => this.session()?.usuario ?? null);
  readonly isAuthenticated = computed(() => this.session() !== null);
  /** Si los roles deciden el acceso (`enforceRoles`); si no, solo los perfiles de bandeja. */
  readonly rolesEnforced = this.config.enforceRoles;
  /** El rol developer ve todo: rutas, menú, bandejas y funciones ocultas en producción. */
  readonly isDeveloper = computed(() => this.user()?.roles.includes(ROLES.DEVELOPER) ?? false);
  /** Momento en que vence el token de acceso (ms), si el backend informó su duración. */
  readonly expiresAt = computed<number | null>(() => this.session()?.expiresAt ?? null);
  /** Si se puede renovar: en modo cookie siempre se intenta (el front no ve la cookie httpOnly). */
  readonly canRefresh = computed(
    () => this.config.refreshInCookie || !!this.session()?.refreshToken,
  );

  constructor() {
    this.tabs.listen((message) => this.onTabMessage(message));
  }

  /** Inicia sesión en la empresa elegida: guarda el token y activa la empresa. El perfil se carga dentro con loadProfile(). */
  login(credentials: LoginCredentials): Observable<void> {
    const company = this.companies.selected();
    if (!company) return throwError(() => this.noCompanyError());

    return this.repository.login({ ...credentials, empresaId: company.id }).pipe(
      tap((result) => this.startSession(result, company, credentials.email)),
      map(() => undefined),
    );
  }

  /** Igual que login(), con el ID token de Google (cuenta vinculada). Solo envía el credential; la empresa elegida se activa en la sesión. */
  loginWithGoogle(credential: string): Observable<void> {
    const company = this.companies.selected();
    if (!company) return throwError(() => this.noCompanyError());

    return this.repository.loginWithGoogle({ credential }).pipe(
      tap((result) => this.startSession(result, company, '')),
      map(() => undefined),
    );
  }

  /** Vincula una cuenta de Google al usuario de la sesión para poder entrar luego con Google. */
  linkGoogle(credential: string): Observable<void> {
    if (!this.session()) return throwError(() => this.noSessionError());
    return this.repository.linkGoogle({ credential });
  }

  /** Indica si el usuario de la sesión ya tiene Google vinculado. */
  googleLinked(): Observable<boolean> {
    if (!this.session()) return throwError(() => this.noSessionError());
    return this.repository.googleStatus();
  }

  /** Pide el usuario de la sesión (GET /auth/me) y lo guarda; el token lo agrega el interceptor. */
  loadProfile(): Observable<User> {
    const session = this.session();
    if (!session)
      return throwError(
        () => ({ status: 401, message: 'No hay sesión iniciada.' }) satisfies ApiError,
      );
    // Conserva los datos ya conocidos (del login) que /auth/me no envía.
    const known = session.usuario;
    return this.repository.me().pipe(
      map((usuario): User => ({
        id: usuario.id || known.id,
        nombre: usuario.nombre || known.nombre,
        email: usuario.email || known.email,
        roles: usuario.roles.length ? usuario.roles : known.roles,
        roleNames: usuario.roleNames?.length ? usuario.roleNames : known.roleNames,
        trayProfiles: usuario.trayProfiles?.length ? usuario.trayProfiles : known.trayProfiles,
      })),
      tap((usuario) => this.setSession({ ...session, usuario })),
    );
  }

  /** Renueva los tokens y conserva el usuario. Una sola petición a la vez: las llamadas simultáneas la comparten. */
  refresh(): Observable<void> {
    this.refreshing ??= this.requestRefresh().pipe(
      finalize(() => (this.refreshing = null)),
      share(),
    );
    return this.refreshing;
  }

  /**
   * Al abrir la app: recupera o renueva la sesión antes de mostrar pantallas.
   * JSON: renueva si el token venció o está por vencer. Cookie: pide tokens con la cookie si había sesión.
   * Un rechazo del backend borra la sesión; una falla de red la conserva (se reintenta luego).
   */
  restoreSession(): Observable<void> {
    const session = this.session();
    const pending = this.config.refreshInCookie
      ? !session && this.storage.get('session') !== null
      : !!session && this.isExpiring(session);
    if (!pending) return of(undefined);
    return this.refresh().pipe(
      catchError((error: ApiError) => {
        if (!isTransientError(error.status)) this.endSession(true);
        return of(undefined);
      }),
    );
  }

  /** Si al token de acceso le queda menos que `SESSION.refreshAheadMs` (o ya venció). */
  isExpiring(session: Pick<Session, 'expiresAt'> | null = this.session()): boolean {
    const expiresAt = session?.expiresAt;
    return expiresAt !== undefined && expiresAt - Date.now() <= SESSION.refreshAheadMs;
  }

  /** Pide el correo de recuperación; el backend busca la cuenta solo por correo. */
  requestPasswordReset(email: string): Observable<void> {
    return this.recovery.requestPasswordReset({ email });
  }

  /** Guarda la nueva contraseña con el token que llegó en el correo. */
  resetPassword(token: string, password: string): Observable<void> {
    return this.recovery.resetPassword({ token, password });
  }

  /** Avisa al backend, cierra la sesión en todas las pestañas y vuelve a la búsqueda de empresa. */
  logout(): void {
    if (this.closing) return;
    this.closing = true;
    forkJoin([...this.beforeLogout].map((task) => task().pipe(catchError(() => of(undefined)))))
      .pipe(
        defaultIfEmpty([]),
        finalize(() => (this.closing = false)),
      )
      .subscribe(() => this.finishLogout());
  }

  /** Registra una tarea previa al cierre de sesión (con el token vigente); debe terminar siempre y pronto. */
  onBeforeLogout(task: () => Observable<void>): void {
    this.beforeLogout.add(task);
  }

  private finishLogout(): void {
    // Se suscribe antes de borrar la sesión: el interceptor ya tomó el token. Un fallo no impide salir.
    const refreshToken = this.session()?.refreshToken;
    if (this.config.refreshInCookie || refreshToken)
      this.repository.logout(refreshToken).subscribe({ error: () => undefined });
    this.endSession(true);
    void this.router.navigateByUrl(APP_PATHS.searchTenant);
  }

  /** Borra la sesión y las empresas sin navegar; con `notifyTabs` también la cierra en las demás pestañas. */
  endSession(notifyTabs = false): void {
    const hadSession = this.session() !== null;
    this.setSession(null);
    this.tenants.clear();
    if (notifyTabs && hadSession) this.tabs.post({ type: 'logout' });
  }

  /** Indica si el usuario puede usar la función: por rol (`ROLE_ACCESS`, y bandeja si la exige) o, sin `enforceRoles`, por perfil (`HIDDEN_FOR`). */
  can(access: AccessKey): boolean {
    if (this.isDeveloper()) return true;
    if (this.config.unavailable?.includes(access)) return false;
    const trayProfiles = this.user()?.trayProfiles ?? [];
    if (this.rolesEnforced) return roleAllows(this.user()?.roles ?? [], access, trayProfiles);
    return canAccess(trayProfiles, access);
  }

  /** Indica si el usuario tiene alguno de los roles; sin `enforceRoles` siempre es true. */
  hasRole(...roles: readonly Role[]): boolean {
    if (!this.config.enforceRoles || this.isDeveloper()) return true;
    const userRoles = this.user()?.roles ?? [];
    return roles.some((r) => userRoles.includes(r));
  }

  /** Guarda la sesión del login y activa la empresa elegida. */
  private startSession({ usuario, ...auth }: LoginResult, company: Company, email: string): void {
    this.setSession({
      ...this.toSessionToken(auth),
      usuario: usuario ?? this.provisionalUser(email),
    });
    this.tenants.setAvailable([this.toTenant(company)]);
    this.tenants.select(company.id);
  }

  /** Convierte la empresa elegida antes del login en la empresa activa de la sesión. */
  private toTenant(company: Company): Tenant {
    return {
      id: company.id,
      nombre: company.nombre,
      esquema: company.esquema,
      settings: {
        currency: this.config.defaultCurrency,
        locale: this.config.defaultLocale,
        features: [FEATURES.INGRESOS],
      },
    };
  }

  /** Token, refresco y vencimiento; conserva el refresco anterior si no llega uno nuevo (en modo cookie no se guarda). */
  private toSessionToken({ token, refreshToken, expiresIn }: AuthToken): Omit<Session, 'usuario'> {
    return {
      token,
      refreshToken: this.config.refreshInCookie
        ? undefined
        : (refreshToken ?? this.session()?.refreshToken),
      expiresAt: expiresIn ? Date.now() + expiresIn * 1000 : undefined,
    };
  }

  /** Renueva con turno entre pestañas: si otra ya renovó mientras se esperaba, usa sus tokens sin pedir otros. */
  private requestRefresh(): Observable<void> {
    if (!this.config.refreshInCookie && !this.session()?.refreshToken)
      return throwError(() => this.cannotRefreshError());
    const before = this.session()?.token;
    return this.tabs.exclusiveRefresh(() =>
      defer(() => (this.adoptRenewedByOtherTab(before) ? of(undefined) : this.fetchTokens())),
    );
  }

  /** Pide tokens nuevos (JSON: con el refresh guardado; cookie: el navegador envía la cookie) y avisa a las pestañas. */
  private fetchTokens(): Observable<void> {
    const refreshToken = this.session()?.refreshToken;
    return this.repository.refresh(refreshToken).pipe(
      map((auth) => {
        // En modo cookie, al abrir la app el usuario sale de lo guardado; si se cerró sesión mientras tanto, no se revive.
        const usuario = this.session()?.usuario ?? this.storage.get('session')?.usuario;
        if (!usuario) throw this.cannotRefreshError();
        const session: Session = { usuario, ...this.toSessionToken(auth) };
        this.setSession(session);
        this.tabs.post({ type: 'renewed', session });
      }),
    );
  }

  /** Toma los tokens que otra pestaña renovó (aviso recibido o lo guardado en modo JSON) si son vigentes. */
  private adoptRenewedByOtherTab(before: string | undefined): boolean {
    const current = this.session();
    if (!current) return false;
    const stored = this.storage.get('session');
    const latest: Session =
      stored?.token && stored.usuario.id === current.usuario.id
        ? { ...stored, token: stored.token }
        : current;
    if (latest.token === before || this.isExpiring(latest)) return false;
    this.session.set(latest);
    return true;
  }

  /** Aviso de otra pestaña: aplica los tokens renovados del mismo usuario o cierra la sesión aquí también. */
  private onTabMessage(message: SessionMessage): void {
    const current = this.session();
    if (!current) return;
    if (message.type === 'logout') {
      this.endSession();
      void this.router.navigateByUrl(APP_PATHS.searchTenant);
    } else if (message.session.usuario.id === current.usuario.id) {
      // La otra pestaña ya lo guardó; aquí solo se actualiza la memoria.
      this.session.set(message.session);
    }
  }

  /** Sesión guardada al recargar: en modo JSON trae el token; en modo cookie el token se pide con restoreSession(). */
  private initialSession(): Session | null {
    const stored = this.storage.get('session');
    if (this.config.refreshInCookie || !stored?.token) return null;
    return { ...stored, token: stored.token };
  }

  private cannotRefreshError(): ApiError {
    return { status: 401, message: 'La sesión no se puede renovar.' };
  }

  private provisionalUser(email: string): User {
    return { id: email, nombre: email, email, roles: [], roleNames: [], trayProfiles: [] };
  }

  private noSessionError(): ApiError {
    return { status: 401, message: 'No hay sesión iniciada.' };
  }

  private noCompanyError(): ApiError {
    return { status: 400, message: 'Selecciona una empresa antes de continuar.' };
  }

  /** Guarda en memoria y en localStorage (modo cookie: sin tokens, solo el usuario). */
  private setSession(session: Session | null): void {
    this.session.set(session);
    if (!session) return this.storage.remove('session');
    const stored: StoredSession = this.config.refreshInCookie
      ? { usuario: session.usuario }
      : session;
    this.storage.set('session', stored);
  }
}
