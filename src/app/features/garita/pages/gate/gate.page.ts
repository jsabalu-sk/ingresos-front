import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MODAL_TEXTS } from '@core/config/modal-texts';
import { entryStatusView } from '@core/entries';
import { ApiError } from '@core/models';
import { PERSON_DOCUMENT_TYPES, Person, documentRule } from '@core/people';
import { ToastService } from '@core/services/toast.service';
import { tenantResource } from '@core/tenant/tenant-resource';
import { controlError } from '@shared/forms/form-errors';
import { documentNumber, revalidateOn } from '@shared/forms/validators';
import {
  BadgeComponent,
  ButtonComponent,
  EmptyStateComponent,
  FormFieldComponent,
  ModalComponent,
  PageTitleComponent,
  SelectComponent,
} from '@shared/ui';
import { GateMarksListComponent } from '../../components/gate-marks-list/gate-marks-list.component';
import { GatePlannedListComponent } from '../../components/gate-planned-list/gate-planned-list.component';
import { GateRepository } from '../../data/gate.repository';
import { GateEntry, GateSearchResult } from '../../models/gate.model';

/** Estado de la última búsqueda. */
type SearchState =
  | { readonly kind: 'idle' }
  | { readonly kind: 'found'; readonly result: GateSearchResult }
  | { readonly kind: 'not-found'; readonly documento: string }
  | { readonly kind: 'error' };

@Component({
  selector: 'app-gate-page',
  imports: [
    ReactiveFormsModule,
    PageTitleComponent,
    FormFieldComponent,
    ButtonComponent,
    BadgeComponent,
    EmptyStateComponent,
    ModalComponent,
    GatePlannedListComponent,
    GateMarksListComponent,
    SelectComponent,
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

  /** Personas con ingreso programado y marcas registradas (GET entry-mark/planned y /marks). */
  protected readonly planned = tenantResource({ stream: () => this.repository.planned() });
  protected readonly marks = tenantResource({ stream: () => this.repository.marks() });

  protected readonly submitted = signal(false);
  protected readonly searching = signal(false);
  protected readonly state = signal<SearchState>({ kind: 'idle' });

  /** Solicitud elegida para registrar (abre la confirmación). */
  protected readonly confirming = signal<GateEntry | null>(null);
  protected readonly registering = signal(false);
  /** Solicitudes con marca registrada en esta búsqueda (por `entry_customer_id`). */
  protected readonly registered = signal<ReadonlySet<string>>(new Set());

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

  /** Busca a la persona y sus solicitudes vigentes. */
  protected search(): void {
    this.submitted.set(true);
    if (this.form.invalid || this.searching()) return;

    const query = this.form.getRawValue();
    this.searching.set(true);
    this.registered.set(new Set());
    this.repository.search(query).subscribe({
      next: (result) => {
        this.searching.set(false);
        this.state.set({ kind: 'found', result });
      },
      error: (error: ApiError) => {
        this.searching.set(false);
        this.state.set(
          error.status === 404
            ? { kind: 'not-found', documento: query.numeroDocumento.trim() }
            : { kind: 'error' },
        );
      },
    });
  }

  /** Busca a una persona de la lista de programados. */
  protected verify(person: Person): void {
    this.form.setValue({
      tipoDocumento: person.tipoDocumento,
      numeroDocumento: person.numeroDocumento,
    });
    this.search();
    // Solo <main> hace scroll: se lleva la vista al resultado.
    document
      .getElementById('gate-result-title')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /** Limpia el formulario y el resultado para la siguiente persona. */
  protected clear(): void {
    this.form.reset();
    this.submitted.set(false);
    this.state.set({ kind: 'idle' });
    this.registered.set(new Set());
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
}
