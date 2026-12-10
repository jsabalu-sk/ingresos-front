import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { APP_CONFIG } from '@core/config/app-config.token';
import { TenantService } from '@core/tenant/tenant.service';
import { Tenant } from '@core/models';
import { MockIngresosRepository } from './mock-ingresos.repository';

const tenant = (id: string): Tenant => ({
  id,
  nombre: id,
  settings: { currency: 'PEN', locale: 'es-PE', features: [] },
});

describe('MockIngresosRepository', () => {
  let repo: MockIngresosRepository;
  let tenants: TenantService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        { provide: APP_CONFIG, useValue: { defaultLocale: 'es-PE', defaultCurrency: 'PEN' } },
      ],
    });
    tenants = TestBed.inject(TenantService);
    tenants.setAvailable([tenant('a'), tenant('b')]);
    repo = TestBed.runInInjectionContext(() => new MockIngresosRepository());
  });

  it('pagina los resultados', async () => {
    tenants.select('a');
    const result = await firstValueFrom(repo.list({ page: 1, pageSize: 10 }));
    expect(result.items.length).toBe(10);
    expect(result.total).toBe(23);
  });

  it('aísla los datos por empresa', async () => {
    tenants.select('a');
    await firstValueFrom(repo.create({ fecha: '2026-11-23', concepto: 'Solo en A', monto: 1 }));
    const enA = await firstValueFrom(repo.list({ page: 1, pageSize: 100, search: 'solo en a' }));

    tenants.select('b');
    const enB = await firstValueFrom(repo.list({ page: 1, pageSize: 100, search: 'solo en a' }));

    expect(enA.total).toBe(1);
    expect(enB.total).toBe(0);
  });
});
