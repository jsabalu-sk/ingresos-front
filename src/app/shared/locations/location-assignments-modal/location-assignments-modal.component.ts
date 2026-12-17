import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
} from '@angular/core';
import { forkJoin } from 'rxjs';
import { MODAL_TEXTS, ModalTexts } from '@core/config/modal-texts';
import { LocationAssignment, LocationAssignmentSource, LocationRepository } from '@core/locations';
import { Id } from '@core/models';
import { ToastService } from '@core/services/toast.service';
import { SubmitState } from '@shared/forms/submit-state';
import {
  ButtonComponent,
  EmptyStateComponent,
  FormFieldComponent,
  ModalComponent,
  SelectComponent,
  SelectOption,
  SkeletonComponent,
} from '@shared/ui';

/** Dueño de las sedes (trabajador o usuario). */
export interface LocationOwner {
  readonly id: Id;
  readonly nombre: string;
}

/**
 * Modal "Sedes": sedes asignadas con Quitar y un selector "Sociedad · Sede" con las que faltan.
 * Quien lo usa da el `source` (employees o users) y provee `LocationRepository`.
 */
@Component({
  selector: 'app-location-assignments-modal',
  imports: [
    ModalComponent,
    FormFieldComponent,
    SelectComponent,
    ButtonComponent,
    EmptyStateComponent,
    SkeletonComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './location-assignments-modal.component.html',
})
export class LocationAssignmentsModalComponent {
  private readonly locationRepository = inject(LocationRepository);
  private readonly toast = inject(ToastService);

  /** Dueño abierto; null con el modal cerrado. */
  readonly owner = model<LocationOwner | null>(null);
  readonly source = input.required<LocationAssignmentSource>();
  /** Frase bajo el título (qué significan las sedes para este dueño). */
  readonly description = input<string>(MODAL_TEXTS.locationAssignments.description);
  /** Se emite al asignar o quitar, para refrescar la lista. */
  readonly changed = output<void>();

  protected readonly texts = computed<ModalTexts>(() => {
    const owner = this.owner();
    return {
      ...MODAL_TEXTS.locationAssignments,
      description: this.description(),
      title: owner?.nombre ? `Sedes de ${owner.nombre}` : MODAL_TEXTS.locationAssignments.title,
    };
  });

  protected readonly loading = signal(false);
  protected readonly loadError = signal(false);
  protected readonly assigned = signal<readonly LocationAssignment[]>([]);
  /** Todas las sedes como "Sociedad · Sede". */
  private readonly catalog = signal<readonly SelectOption[]>([]);
  protected readonly options = computed(() => {
    const owned = new Set(this.assigned().map((s) => String(s.locationId)));
    return this.catalog().filter((o) => !owned.has(o.value));
  });
  /** Nombre de cada sede por id, por si la asignación no trae el nombre. */
  private readonly names = computed(
    () => new Map(this.catalog().map((o) => [o.value, o.label] as const)),
  );

  protected readonly selected = signal('');
  protected readonly submission = new SubmitState();
  /** Asignación que se está quitando. */
  protected readonly removing = signal<string | null>(null);

  constructor() {
    effect(() => {
      if (this.owner()?.id) untracked(() => this.load());
    });
  }

  protected label(sede: LocationAssignment): string {
    return this.names().get(String(sede.locationId)) ?? (sede.nombre || 'Sede sin nombre');
  }

  protected load(): void {
    const id = this.owner()?.id;
    if (!id) return;
    this.loading.set(true);
    this.loadError.set(false);
    this.selected.set('');
    this.submission.reset();
    forkJoin({
      assigned: this.source().list(id),
      organizations: this.locationRepository.organizations(),
      locations: this.locationRepository.locations(),
    }).subscribe({
      next: ({ assigned, organizations, locations }) => {
        const orgs = new Map(organizations.map((o) => [String(o.id), o.nombre] as const));
        this.catalog.set(
          locations.map((l) => {
            const org = orgs.get(String(l.organizationId));
            return { value: String(l.id), label: org ? `${org} · ${l.nombre}` : l.nombre };
          }),
        );
        this.assigned.set(assigned);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.loadError.set(true);
      },
    });
  }

  protected close(): void {
    if (!this.submission.saving() && !this.removing()) this.owner.set(null);
  }

  protected assign(): void {
    const id = this.owner()?.id;
    const locationId = this.selected();
    if (!id || !locationId) return;
    this.submission.run(this.source().assign(id, locationId), {
      fallbackError: MODAL_TEXTS.locationAssignments.error,
      backendStatuses: [400, 409, 422],
      onSuccess: () => {
        this.toast.success(MODAL_TEXTS.locationAssignments.success);
        this.changed.emit();
        this.load();
      },
    });
  }

  protected remove(sede: LocationAssignment): void {
    const id = this.owner()?.id;
    if (!id || !sede.id || this.removing()) return;
    this.removing.set(String(sede.id));
    this.source()
      .remove(id, sede.id)
      .subscribe({
        next: () => {
          this.removing.set(null);
          this.toast.success('Sede quitada.');
          this.changed.emit();
          this.load();
        },
        error: () => {
          this.removing.set(null);
          this.toast.error('No se pudo quitar la sede. Inténtalo de nuevo.');
        },
      });
  }
}
