import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MODAL_TEXTS } from '@core/config/modal-texts';
import { localToday } from '@core/data/date-utils';
import { fullName } from '@core/people';
import { ToastService } from '@core/services/toast.service';
import { tenantResource } from '@core/tenant/tenant-resource';
import {
  LocationAssignmentsModalComponent,
  LocationOwner,
} from '@shared/locations/location-assignments-modal/location-assignments-modal.component';
import {
  BadgeComponent,
  ButtonComponent,
  CardComponent,
  EmptyStateComponent,
  IconComponent,
  PageTitleComponent,
  PaginatorComponent,
  SkeletonComponent,
} from '@shared/ui';
import { EMPLOYEE_BLOCK_BADGE } from '../../components/block-status-view';
import { EmployeeBlocksModalComponent } from '../../components/employee-blocks-modal/employee-blocks-modal.component';
import { EmployeeBulkModalComponent } from '../../components/employee-bulk-modal/employee-bulk-modal.component';
import { EmployeeFormModalComponent } from '../../components/employee-form-modal/employee-form-modal.component';
import { EmployeesRepository } from '../../data/employees.repository';
import { Employee, blockStatusByEmployee } from '../../models/employee.model';

const PAGE_SIZES = [10, 20, 50] as const;

/** Aviso cuando el backend no envía el id del trabajador. */
const NO_ID_HINT = 'El servicio aún no envía el id de este trabajador.';

/** P-20 · Trabajadores: personal propio de la empresa, con sus sedes y bloqueos. */
@Component({
  selector: 'app-employees-page',
  imports: [
    PageTitleComponent,
    BadgeComponent,
    ButtonComponent,
    CardComponent,
    EmptyStateComponent,
    IconComponent,
    SkeletonComponent,
    PaginatorComponent,
    EmployeeFormModalComponent,
    EmployeeBulkModalComponent,
    LocationAssignmentsModalComponent,
    EmployeeBlocksModalComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-5' },
  templateUrl: './employees.page.html',
})
export class EmployeesPage {
  private readonly repository = inject(EmployeesRepository);
  private readonly toast = inject(ToastService);

  protected readonly noIdHint = NO_ID_HINT;
  protected readonly pageSizes = PAGE_SIZES;
  protected readonly fullName = fullName;

  protected readonly page = signal(1);
  protected readonly limit = signal<number>(PAGE_SIZES[0]);
  protected readonly employees = tenantResource({
    params: () => ({ page: this.page(), limit: this.limit() }),
    stream: ({ page, limit }) => this.repository.list(page, limit),
  });
  protected readonly items = computed(() => this.employees.value()?.items ?? []);
  protected readonly total = computed(() => this.employees.value()?.total ?? 0);

  /** Bloqueos activos de todos; si falla, la lista se muestra sin insignias. */
  protected readonly activeBlocks = tenantResource({
    stream: () => this.repository.activeBlocks(),
  });
  private readonly blockByEmployee = computed(() =>
    blockStatusByEmployee(this.activeBlocks.value() ?? [], localToday()),
  );

  protected readonly formOpen = signal(false);
  protected readonly bulkOpen = signal(false);
  /** Sedes del trabajador (`employees/{id}/locations`) para el modal compartido. */
  protected readonly locationSource = this.repository.locations;
  /** Trabajador con el modal de sedes o de bloqueos abierto. */
  protected readonly locationsOf = signal<LocationOwner | null>(null);
  protected readonly blocksOf = signal<Employee | null>(null);

  /** Insignia de bloqueo del trabajador, o null si no tiene. */
  protected blockBadge(employee: Employee) {
    const status = employee.id ? this.blockByEmployee().get(employee.id) : undefined;
    return status ? EMPLOYEE_BLOCK_BADGE[status] : null;
  }

  /** Sedes como texto; guion si no tiene. */
  protected sedes(employee: Employee): string {
    return (
      employee.sedes
        .map((s) => s.nombre)
        .filter(Boolean)
        .join(', ') || '—'
    );
  }

  protected openLocations(employee: Employee): void {
    const { tipoDocumento, numeroDocumento } = employee.persona;
    this.locationsOf.set({
      id: employee.id,
      nombre: fullName(employee.persona),
      detalle: `${tipoDocumento} ${numeroDocumento}`,
    });
  }

  protected changePageSize(limit: number): void {
    this.limit.set(limit);
    this.page.set(1);
  }

  protected onCreated(): void {
    this.toast.success(MODAL_TEXTS.newEmployee.success);
    this.employees.reload();
  }
}
