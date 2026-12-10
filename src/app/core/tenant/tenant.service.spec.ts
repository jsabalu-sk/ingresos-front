import { TestBed } from '@angular/core/testing';
import { APP_CONFIG } from '@core/config/app-config.token';
import { AppConfig } from '@core/config/app-config.model';
import { FEATURES } from '@core/config/features';
import { Tenant } from '@core/models';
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

const tenant = (id: string, overrides: Partial<Tenant> = {}): Tenant => ({
  id,
  nombre: `Empresa ${id}`,
  settings: { currency: 'PEN', locale: 'es-PE', features: [] },
  ...overrides,
});

describe('TenantService', () => {
  let service: TenantService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [{ provide: APP_CONFIG, useValue: CONFIG }] });
    service = TestBed.inject(TenantService);
  });

  it('selecciona automáticamente si solo hay una empresa', () => {
    service.setAvailable([tenant('a')]);
    expect(service.currentId()).toBe('a');
  });

  it('no selecciona nada si hay varias empresas', () => {
    service.setAvailable([tenant('a'), tenant('b')]);
    expect(service.hasTenant()).toBe(false);
    expect(service.hasMultiple()).toBe(true);
  });

  it('ignora una empresa que no está disponible', () => {
    service.setAvailable([tenant('a'), tenant('b')]);
    service.select('x');
    expect(service.current()).toBeNull();
  });

  it('expone moneda y módulos de la empresa activa', () => {
    service.setAvailable([
      tenant('a'),
      tenant('b', {
        settings: { currency: 'USD', locale: 'es-PE', features: [FEATURES.INGRESOS] },
      }),
    ]);
    expect(service.currency()).toBe('PEN');
    service.select('b');
    expect(service.currency()).toBe('USD');
    expect(service.hasFeature(FEATURES.INGRESOS)).toBe(true);
  });

  it('clear() limpia empresas y selección', () => {
    service.setAvailable([tenant('a')]);
    service.clear();
    expect(service.available()).toEqual([]);
    expect(service.current()).toBeNull();
  });
});
