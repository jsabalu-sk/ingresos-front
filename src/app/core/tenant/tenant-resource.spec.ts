import { Injector, runInInjectionContext, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';
import { APP_CONFIG } from '@core/config/app-config.token';
import { AppConfig } from '@core/config/app-config.model';
import { tenantResource } from './tenant-resource';
import { TenantService } from './tenant.service';

const CONFIG: AppConfig = {
  production: false,
  appName: 'Test',
  apiUrl: '/api',
  useMock: true,
  enforceRoles: true,
  tenantHeader: 'X-Tenant-Id',
  googleClientId: 'test-client-id',
  refreshInCookie: false,
  defaultTheme: { primaryColor: '#000000' },
  defaultLocale: 'es-PE',
  defaultCurrency: 'PEN',
};

describe('tenantResource', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [{ provide: APP_CONFIG, useValue: CONFIG }] });
    TestBed.inject(TenantService).setAvailable([
      { id: '5', nombre: 'Demo', settings: { currency: 'PEN', locale: 'es-PE', features: [] } },
    ]);
  });

  const create = <T>(stream: () => Observable<T>) =>
    runInInjectionContext(TestBed.inject(Injector), () => tenantResource({ stream }));

  it('entrega el valor cuando la carga funciona', async () => {
    const res = create(() => of([1, 2]));
    await vi.waitFor(() => {
      TestBed.tick();
      expect(res.status()).toBe('resolved');
    });
    expect(res.value()).toEqual([1, 2]);
  });

  it('no vuelve a pedir si el parámetro conserva su valor', async () => {
    const detail = signal({ id: 'a' });
    const stream = vi.fn(() => of(1));
    const res = runInInjectionContext(TestBed.inject(Injector), () =>
      tenantResource({ params: () => detail().id, stream }),
    );
    await vi.waitFor(() => {
      TestBed.tick();
      expect(res.status()).toBe('resolved');
    });
    detail.set({ id: 'a' });
    TestBed.tick();
    expect(stream).toHaveBeenCalledTimes(1);
    detail.set({ id: 'b' });
    TestBed.tick();
    expect(stream).toHaveBeenCalledTimes(2);
  });

  it('value() no lanza si la carga falla: da undefined y expone el error', async () => {
    const res = create(() => throwError(() => ({ status: 500, message: 'Internal server error' })));
    await vi.waitFor(() => {
      TestBed.tick();
      expect(res.status()).toBe('error');
    });
    expect(() => res.value()).not.toThrow();
    expect(res.value()).toBeUndefined();
    expect(res.error()).toBeTruthy();
  });
});
