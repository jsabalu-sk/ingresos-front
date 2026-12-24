import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastService } from '@core/services/toast.service';
import { TenantService } from '@core/tenant/tenant.service';
import { GateRepository } from '../../data/gate.repository';
import { GateMarkType } from '../../models/gate.model';
import { GatePage } from './gate.page';

const first = { tipoDocumento: 'DNI', numeroDocumento: '70000001' };
const second = { tipoDocumento: 'DNI', numeroDocumento: '70000002' };

describe('GatePage', () => {
  const repository = {
    planned: () => of([]),
    marks: () => of([]),
    employeeMarks: () => of([]),
    search: vi.fn(),
    register: vi.fn(),
    searchEmployee: vi.fn(),
    registerEmployee: vi.fn(),
  };
  // Los miembros protegidos se usan como lo hace la plantilla.
  let page: {
    form: GatePage['form'];
    selectMode: GatePage['selectMode'];
    search: GatePage['search'];
    onScanned: GatePage['onScanned'];
    registerEmployee: GatePage['registerEmployee'];
    employeeMarked: GatePage['employeeMarked'];
    numberError: GatePage['numberError'];
  };
  const number = () => page.form.controls.numeroDocumento.value;

  beforeEach(() => {
    repository.search.mockReset().mockReturnValue(of({ persona: first, solicitudes: [] }));
    repository.register.mockReset();
    repository.searchEmployee.mockReset().mockReturnValue(of({ autorizado: true }));
    repository.registerEmployee.mockReset().mockReturnValue(of('INGRESO'));
    TestBed.configureTestingModule({
      providers: [
        { provide: GateRepository, useValue: repository },
        { provide: ToastService, useValue: {} },
        { provide: TenantService, useValue: { currentId: () => 't1' } },
      ],
    });
    page = TestBed.runInInjectionContext(() => new GatePage()) as unknown as typeof page;
    page.selectMode('employee');
  });

  it('al escanear marca a esa persona y deja el número vacío, sin error', () => {
    page.onScanned(first.numeroDocumento);
    expect(repository.registerEmployee).toHaveBeenCalledWith(first);
    expect(number()).toBe('');
    expect(page.numberError()).toBeNull();
  });

  it('al escanear a un visitante solo lo busca: no registra ninguna marca', () => {
    page.selectMode('visitor');
    page.onScanned(first.numeroDocumento);
    expect(repository.search).toHaveBeenCalledWith(first);
    expect(repository.register).not.toHaveBeenCalled();
    expect(repository.registerEmployee).not.toHaveBeenCalled();
  });

  it('reintentar la marca usa a la misma persona aunque el campo esté vacío', () => {
    repository.registerEmployee.mockReturnValueOnce(throwError(() => ({ status: 500 })));
    page.onScanned(first.numeroDocumento);
    page.registerEmployee();
    expect(repository.registerEmployee.mock.calls).toEqual([[first], [first]]);
  });

  it('conserva el número si falla la conexión y lo borra si no existe', () => {
    repository.searchEmployee.mockReturnValueOnce(throwError(() => ({ status: 0 })));
    page.onScanned(first.numeroDocumento);
    expect(number()).toBe(first.numeroDocumento);

    repository.searchEmployee.mockReturnValueOnce(throwError(() => ({ status: 404 })));
    page.search();
    expect(number()).toBe('');
    expect(repository.registerEmployee).not.toHaveBeenCalled();
  });

  it('una respuesta atrasada no se muestra como la marca de la siguiente persona', () => {
    const slow = new Subject<GateMarkType>();
    repository.registerEmployee.mockReturnValueOnce(slow).mockReturnValueOnce(of('INGRESO'));
    page.onScanned(first.numeroDocumento);
    page.onScanned(second.numeroDocumento);
    slow.next('SALIDA');
    expect(page.employeeMarked()).toBe('INGRESO');
  });
});
