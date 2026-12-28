import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  model,
  output,
  signal,
  untracked,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MODAL_TEXTS, ModalTexts } from '@core/config/modal-texts';
import { localToday } from '@core/data/date-utils';
import { FormatService } from '@core/format/format.service';
import { fullName } from '@core/people';
import { ToastService } from '@core/services/toast.service';
import { DATE_RANGE_MESSAGE, controlError } from '@shared/forms/form-errors';
import { SubmitState } from '@shared/forms/submit-state';
import { dateRangeValidator, minTrimmedLength } from '@shared/forms/validators';
import {
  BadgeComponent,
  ButtonComponent,
  EmptyStateComponent,
  FormFieldComponent,
  IconComponent,
  ModalComponent,
  SkeletonComponent,
} from '@shared/ui';
import { EmployeesRepository } from '../../data/employees.repository';
import { Employee, EmployeeBlock, blockStatus, canResolveBlock } from '../../models/employee.model';
import { BLOCK_STATUS_VIEW } from '../block-status-view';

/** Modal "Bloqueos": historial de bloqueos del trabajador, bloqueo nuevo y levantar uno vigente. */
@Component({
  selector: 'app-employee-blocks-modal',
  imports: [
    ReactiveFormsModule,
    ModalComponent,
    IconComponent,
    FormFieldComponent,
    BadgeComponent,
    ButtonComponent,
    EmptyStateComponent,
    SkeletonComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './employee-blocks-modal.component.html',
})
export class EmployeeBlocksModalComponent {
  private readonly repository = inject(EmployeesRepository);
  private readonly toast = inject(ToastService);
  private readonly format = inject(FormatService);
  private readonly fb = inject(NonNullableFormBuilder);

  /** Trabajador abierto; null con el modal cerrado. */
  readonly employee = model<Employee | null>(null);
  /** Se creó o levantó un bloqueo. */
  readonly changed = output<void>();

  protected readonly resolveTexts = MODAL_TEXTS.resolveEmployeeBlock;
  protected readonly texts = computed<ModalTexts>(() => {
    const employee = this.employee();
    return {
      ...MODAL_TEXTS.employeeBlocks,
      description: employee
        ? `${fullName(employee.persona)} · ${employee.persona.tipoDocumento} ${employee.persona.numeroDocumento}`
        : undefined,
    };
  });

  protected readonly loading = signal(false);
  protected readonly loadError = signal(false);
  private readonly blocks = signal<readonly EmployeeBlock[]>([]);
  protected readonly rows = computed(() => {
    const day = localToday();
    return this.blocks().map((block) => {
      const status = blockStatus(block, day);
      return { block, status: BLOCK_STATUS_VIEW[status], canResolve: canResolveBlock(status) };
    });
  });

  protected readonly minDate = localToday();
  protected readonly form = this.fb.group(
    {
      inicio: [this.minDate, Validators.required],
      fin: ['', Validators.required],
      motivo: ['', [Validators.required, minTrimmedLength(3)]],
    },
    { validators: dateRangeValidator },
  );
  protected readonly submitted = signal(false);
  protected readonly submission = new SubmitState();

  /** Bloqueo con la confirmación abierta, y el que se está levantando. */
  protected readonly confirming = signal<string | null>(null);
  protected readonly resolving = signal<string | null>(null);

  constructor() {
    effect(() => {
      if (this.employee()?.id) untracked(() => this.load());
    });
  }

  protected date(value: string): string {
    return this.format.date(value) || '—';
  }

  protected fieldError(field: 'inicio' | 'fin' | 'motivo'): string | null {
    const control = this.form.controls[field];
    if (field === 'fin' && !control.errors && this.form.hasError('dateRange'))
      return this.submitted() || control.touched ? DATE_RANGE_MESSAGE : null;
    return controlError(control, this.submitted());
  }

  protected load(): void {
    const id = this.employee()?.id;
    if (!id) return;
    this.loading.set(true);
    this.loadError.set(false);
    this.confirming.set(null);
    this.repository.blocks(id).subscribe({
      next: (blocks) => {
        this.blocks.set(blocks);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.loadError.set(true);
      },
    });
  }

  protected close(): void {
    if (this.submission.saving() || this.resolving()) return;
    this.employee.set(null);
    this.form.reset();
    this.submitted.set(false);
    this.submission.reset();
  }

  protected save(): void {
    this.submitted.set(true);
    const id = this.employee()?.id;
    if (!id || this.submission.saving()) return;
    if (this.form.invalid) {
      this.submission.setError('Revisa los datos marcados.');
      return;
    }
    this.submission.run(this.repository.block(id, this.form.getRawValue()), {
      fallbackError: MODAL_TEXTS.employeeBlocks.error,
      backendStatuses: [400, 409, 422],
      onSuccess: () => {
        this.toast.success(MODAL_TEXTS.employeeBlocks.success);
        this.form.reset();
        this.submitted.set(false);
        this.changed.emit();
        this.load();
      },
    });
  }

  protected resolve(block: EmployeeBlock): void {
    if (!block.id || this.resolving()) return;
    this.resolving.set(block.id);
    this.repository.resolveBlock(block.id).subscribe({
      next: () => {
        this.resolving.set(null);
        this.toast.success(this.resolveTexts.success);
        this.changed.emit();
        this.load();
      },
      error: () => {
        this.resolving.set(null);
        this.toast.error(this.resolveTexts.error);
      },
    });
  }
}
