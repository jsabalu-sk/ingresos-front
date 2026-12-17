import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  model,
  output,
  signal,
} from '@angular/core';
import { MODAL_TEXTS, ModalTexts } from '@core/config/modal-texts';
import { downloadBlob } from '@core/files';
import { ToastService } from '@core/services/toast.service';
import { SubmitState } from '@shared/forms/submit-state';
import { ButtonComponent, FileDropComponent, ModalComponent } from '@shared/ui';
import { EmployeeCsvRow, parseEmployeeCsv, parseEmployeeRows } from '../../data/employee-csv';
import { buildEmployeeTemplate, readEmployeeExcel } from '../../data/employee-excel';
import { EmployeesRepository } from '../../data/employees.repository';
import { BulkEmployeesResult } from '../../models/employee.model';

/** Tamaño máximo del archivo: de sobra para miles de filas. */
const MAX_BYTES = 1024 * 1024;

/** Carga masiva: lee un Excel o CSV, muestra las filas con error y envía las válidas a POST /employees/bulk. */
@Component({
  selector: 'app-employee-bulk-modal',
  imports: [ModalComponent, FileDropComponent, ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './employee-bulk-modal.component.html',
})
export class EmployeeBulkModalComponent {
  private readonly repository = inject(EmployeesRepository);
  private readonly toast = inject(ToastService);

  readonly open = model(false);
  /** Se emite si se registró al menos uno. */
  readonly saved = output<void>();

  protected readonly fileName = signal('');
  protected readonly fileError = signal<string | null>(null);
  protected readonly rows = signal<readonly EmployeeCsvRow[]>([]);
  protected readonly result = signal<BulkEmployeesResult | null>(null);
  protected readonly submission = new SubmitState();

  protected readonly valid = computed(() => this.rows().filter((r) => !r.error));
  protected readonly invalid = computed(() => this.rows().filter((r) => r.error));
  protected readonly texts = computed<ModalTexts>(() => {
    const count = this.valid().length;
    return {
      ...MODAL_TEXTS.bulkEmployees,
      primary: count === 1 ? 'Registrar 1 trabajador' : `Registrar ${count} trabajadores`,
    };
  });

  constructor() {
    effect(() => {
      if (this.open()) this.clear();
    });
  }

  protected downloadTemplate(): void {
    buildEmployeeTemplate().then(
      (blob) => downloadBlob(blob, 'plantilla-trabajadores.xlsx'),
      () => this.toast.error('No se pudo generar la plantilla.'),
    );
  }

  protected read(file: File): void {
    this.clear();
    this.fileName.set(file.name);
    const excel = /\.xlsx$/i.test(file.name);
    if (!excel && !/\.csv$/i.test(file.name)) {
      this.fileError.set('El archivo debe ser Excel (.xlsx) o CSV.');
      return;
    }
    if (file.size > MAX_BYTES) {
      this.fileError.set('El archivo supera 1 MB.');
      return;
    }
    const parsed = excel
      ? readEmployeeExcel(file).then(parseEmployeeRows)
      : file.text().then(parseEmployeeCsv);
    parsed.then(
      (rows) => {
        if (!rows.length) this.fileError.set('El archivo no tiene personas.');
        this.rows.set(rows);
      },
      () => this.fileError.set('No se pudo leer el archivo.'),
    );
  }

  protected send(): void {
    const personas = this.valid().map((r) => r.persona);
    if (!personas.length) return;
    this.submission.run(this.repository.createMany(personas), {
      fallbackError: MODAL_TEXTS.bulkEmployees.error,
      backendStatuses: [400, 409, 422],
      onSuccess: (result) => {
        this.result.set(result);
        if (result.creados > 0) this.saved.emit();
      },
    });
  }

  protected close(): void {
    if (!this.submission.saving()) this.open.set(false);
  }

  protected clear(): void {
    this.fileName.set('');
    this.fileError.set(null);
    this.rows.set([]);
    this.result.set(null);
    this.submission.reset();
  }
}
