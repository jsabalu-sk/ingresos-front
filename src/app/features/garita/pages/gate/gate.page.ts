import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { map } from 'rxjs';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MODAL_TEXTS } from '@core/config/modal-texts';
import { entryStatusView } from '@core/entries';
import { ApiError } from '@core/models';
import { PERSON_DOCUMENT_TYPES, Person, documentRule } from '@core/people';
import { ToastService } from '@core/services/toast.service';
import { tenantResource } from '@core/tenant/tenant-resource';
import { controlError } from '@shared/forms/form-errors';
import { submitErrorMessage } from '@shared/forms/submit-state';
import { documentNumber, revalidateOn } from '@shared/forms/validators';
import {
  BadgeComponent,
  ButtonComponent,
  CardComponent,
  EmptyStateComponent,
  FormFieldComponent,
  IconComponent,
  ModalComponent,
  PageTitleComponent,
  SelectComponent,
  TabItem,
  TabsComponent,
} from '@shared/ui';
import { GateEmployeeResultComponent } from '../../components/gate-employee-result/gate-employee-result.component';
import { GateMarksListComponent } from '../../components/gate-marks-list/gate-marks-list.component';
import { GatePlannedListComponent } from '../../components/gate-planned-list/gate-planned-list.component';
import { GateScannerModalComponent } from '../../components/gate-scanner-modal/gate-scanner-modal.component';
import { GateRepository } from '../../data/gate.repository';
import {
  GateEmployeeResult,
  GateEntry,
  GateMarkType,
  GateMode,
  GateSearchQuery,
  GateSearchResult,
} from '../../models/gate.model';

/** Error al registrar la marca de un trabajador si el backend no da motivo. */
const EMPLOYEE_MARK_ERROR = 'No se pudo registrar la marca. Inténtalo de nuevo.';

const MODES: readonly TabItem<GateMode>[] = [
  { value: 'visitor', label: 'Visitante', icon: 'users' },
  { value: 'employee', label: 'Trabajador', icon: 'user-check' },
];

type RecordTab = 'planned' | 'marks';

const RECORD_TABS: readonly TabItem<RecordTab>[] = [
  { value: 'planned', label: 'Ingresos programados' },
  { value: 'marks', label: 'Marcas registradas' },
];

/** Estado de la última búsqueda. */
type SearchState =
  | { readonly kind: 'idle' }
  | { readonly kind: 'found'; readonly result: GateSearchResult }
  | { readonly kind: 'employee'; readonly result: GateEmployeeResult }
  | { readonly kind: 'not-found'; readonly documento: string }
  | { readonly kind: 'error' };

@Component({
  selector: 'app-gate-page',
  imports: [
    ReactiveFormsModule,
    PageTitleComponent,
    FormFieldComponent,
    ButtonComponent,
    CardComponent,
    BadgeComponent,
    EmptyStateComponent,
    IconComponent,
    ModalComponent,
    GatePlannedListComponent,
    GateMarksListComponent,
    GateEmployeeResultComponent,
    GateScannerModalComponent,
    SelectComponent,
    TabsComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
  templateUrl: './gate.page.html',
})
export class GatePage {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly repository = inject(GateRepository);
  private readonly toast = inject(ToastService);

  protected readonly documentTypes = PERSON_DOCUMENT_TYPES;
  protected readonly modals = MODAL_TEXTS;
  protected readonly statusView = entryStatusView;

  protected readonly form = this.fb.group({
    tipoDocumento: [PERSON_DOCUMENT_TYPES[0].value, Validators.required],
    numeroDocumento: ['', [Validators.required, documentNumber(PERSON_DOCUMENT_TYPES)]],
  });

  protected readonly modes = MODES;
  protected readonly recordTabs = RECORD_TABS;
  protected readonly recordTab = signal<RecordTab>('planned');
  /** Registros desplegados bajo la verificación. */
  protected readonly recordsOpen = signal(false);
  protected readonly mode = signal<GateMode>('visitor');
  private readonly whenMode = (mode: GateMode) => () => (this.mode() === mode ? true : undefined);

  /** Visitantes: programados y marcas (GET entry-mark/planned y /marks). Trabajadores: marcas de hoy. */
  protected readonly planned = tenantResource({
    params: this.whenMode('visitor'),
    stream: () => this.repository.planned(),
  });
  protected readonly marks = tenantResource({
    params: this.whenMode('visitor'),
    stream: () => this.repository.marks(),
  });
  protected readonly employeeMarks = tenantResource({
    params: this.whenMode('employee'),
    stream: () => this.repository.employeeMarks(),
  });

  protected readonly submitted = signal(false);
  protected readonly searching = signal(false);
  protected readonly state = signal<SearchState>({ kind: 'idle' });

  /** Solicitud elegida para registrar (abre la confirmación). */
  protected readonly confirming = signal<GateEntry | null>(null);
  protected readonly registering = signal(false);
  /** Solicitudes con marca registrada en esta búsqueda (por `entry_customer_id`). */
  protected readonly registered = signal<ReadonlySet<string>>(new Set());

  /** Trabajador: la marca se registra sola al buscar. Tipo registrado (undefined: aún no), en curso y error. */
  protected readonly employeeMarked = signal<GateMarkType | null | undefined>(undefined);
  protected readonly employeeMarking = signal(false);
  protected readonly employeeMarkError = signal<string | null>(null);
  /** Trabajador del resultado: la marca y su reintento lo usan, porque el campo ya quedó vacío. */
  private employeeQuery: GateSearchQuery | null = null;

  /** Escáner del DNI abierto. */
  protected readonly scanning = signal(false);

  private readonly tipo = signal(this.form.controls.tipoDocumento.value);
  protected readonly rule = computed(() => documentRule(PERSON_DOCUMENT_TYPES, this.tipo()));

  constructor() {
    const { tipoDocumento, numeroDocumento } = this.form.controls;
    revalidateOn(tipoDocumento, numeroDocumento);
    tipoDocumento.valueChanges.subscribe((value) => this.tipo.set(value));
  }

  protected numberError(): string | null {
    return controlError(this.form.controls.numeroDocumento, this.submitted());
  }

  /** Cambia entre visitante y trabajador; el documento escrito se conserva. */
  protected selectMode(mode: GateMode): void {
    this.mode.set(mode);
    this.state.set({ kind: 'idle' });
    this.registered.set(new Set());
    this.resetEmployeeMark();
  }

  /** Busca a la persona: visitante con sus solicitudes vigentes, o trabajador y si puede marcar. */
  protected search(): void {
    this.submitted.set(true);
    if (this.form.invalid || this.searching()) return;

    const query = this.form.getRawValue();
    const employee = this.mode() === 'employee';
    this.searching.set(true);
    this.registered.set(new Set());
    this.resetEmployeeMark();
    const request = employee
      ? this.repository
          .searchEmployee(query)
          .pipe(map((result): SearchState => ({ kind: 'employee', result })))
      : this.repository
          .search(query)
          .pipe(map((result): SearchState => ({ kind: 'found', result })));
    request.subscribe({
      next: (state) => {
        this.searching.set(false);
        this.state.set(state);
        if (state.kind !== 'employee') return;
        // Trabajador: la marca se registra al buscar, esté autorizado o no (queda el intento en garita).
        this.employeeQuery = query;
        this.clearNumber(query);
        this.registerEmployee();
      },
      error: (error: ApiError) => {
        this.searching.set(false);
        // Con otro error se conserva el número para Reintentar.
        if (employee && error.status === 404) this.clearNumber(query);
        this.state.set(
          error.status === 404
            ? { kind: 'not-found', documento: query.numeroDocumento.trim() }
            : { kind: 'error' },
        );
      },
    });
  }

  /** Deja el número vacío para la siguiente persona, salvo que ya se esté escribiendo otro. */
  private clearNumber(query: GateSearchQuery): void {
    const { numeroDocumento } = this.form.controls;
    if (numeroDocumento.value !== query.numeroDocumento) return;
    numeroDocumento.reset();
    this.submitted.set(false);
  }

  /** DNI leído con la cámara: busca como al escribirlo (solo al trabajador se le registra la marca sola). */
  protected onScanned(dni: string): void {
    this.scanning.set(false);
    this.form.setValue({ tipoDocumento: 'DNI', numeroDocumento: dni });
    this.search();
  }

  /** Busca a una persona de la lista de programados. */
  protected verify(person: Person): void {
    this.form.setValue({
      tipoDocumento: person.tipoDocumento,
      numeroDocumento: person.numeroDocumento,
    });
    this.search();
    // Solo <main> hace scroll: se lleva la vista al resultado.
    document.getElementById('gate-result')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /** Limpia el formulario y el resultado para la siguiente persona. */
  protected clear(): void {
    this.form.reset();
    this.submitted.set(false);
    this.state.set({ kind: 'idle' });
    this.registered.set(new Set());
    this.resetEmployeeMark();
  }

  private textsFor(entry: GateEntry) {
    return entry.autorizado ? MODAL_TEXTS.registerEntryMark : MODAL_TEXTS.registerDeniedMark;
  }

  protected isRegistered(entry: GateEntry): boolean {
    return this.registered().has(entry.personaSolicitudId);
  }

  /** Registra la marca de la solicitud confirmada (autorizada o no; `authorized` va en la marca). */
  protected register(): void {
    const entry = this.confirming();
    if (!entry || this.registering()) return;

    this.registering.set(true);
    this.repository.register(entry).subscribe({
      next: () => {
        this.registering.set(false);
        this.confirming.set(null);
        this.registered.update((ids) => new Set(ids).add(entry.personaSolicitudId));
        this.toast.success(this.textsFor(entry).success);
        this.marks.reload();
      },
      error: () => {
        this.registering.set(false);
        this.toast.error(this.textsFor(entry).error);
      },
    });
  }

  /** Registra la marca del trabajador buscado (también al reintentar); el backend decide ingreso o salida. */
  protected registerEmployee(): void {
    const query = this.employeeQuery;
    if (!query || this.employeeMarking()) return;
    this.employeeMarking.set(true);
    this.employeeMarkError.set(null);
    this.repository.registerEmployee(query).subscribe({
      next: (type) => {
        this.employeeMarks.reload();
        // Ya se busca a otra persona: esta respuesta no es la del resultado en pantalla.
        if (this.employeeQuery !== query) return;
        this.employeeMarking.set(false);
        this.employeeMarked.set(type);
      },
      error: (error: ApiError) => {
        if (this.employeeQuery !== query) return;
        this.employeeMarking.set(false);
        // Si el backend rechaza la marca, se muestra su motivo.
        this.employeeMarkError.set(
          submitErrorMessage(error, EMPLOYEE_MARK_ERROR, [400, 403, 404, 409, 422]) ??
            EMPLOYEE_MARK_ERROR,
        );
      },
    });
  }

  private resetEmployeeMark(): void {
    this.employeeQuery = null;
    this.employeeMarked.set(undefined);
    this.employeeMarking.set(false);
    this.employeeMarkError.set(null);
  }
}
