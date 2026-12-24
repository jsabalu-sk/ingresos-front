import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MODAL_TEXTS } from '@core/config/modal-texts';
import { TRAY_PROFILE } from '@core/config/profiles';
import { fullName } from '@core/people';
import { ToastService } from '@core/services/toast.service';
import { ButtonComponent, EmptyStateComponent, ModalComponent, SkeletonComponent } from '@shared/ui';
import { AddPersonModalComponent } from '../../components/add-person-modal/add-person-modal.component';
import { EntryPeopleListComponent } from '../../components/entry-people-list/entry-people-list.component';
import { EntryRequestRepository } from '../../data/entry-request.repository';
import { EntryTrayContext } from '../../data/entry-tray-context';
import { EntryPerson } from '../../models';

type ToggleAction = 'disable' | 'enable';

/** P-11 · Personas que ingresarán: lista con el avance de sus requisitos, alta y corrección de personas. */
@Component({
  selector: 'app-entry-people-page',
  imports: [
    ButtonComponent,
    EmptyStateComponent,
    SkeletonComponent,
    ModalComponent,
    AddPersonModalComponent,
    EntryPeopleListComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
  templateUrl: './entry-people.page.html',
})
export class EntryPeoplePage {
  private readonly toast = inject(ToastService);
  private readonly repository = inject(EntryRequestRepository);

  /** Estado compartido con la vista de la solicitud. */
  private readonly ctx = inject(EntryTrayContext);
  /** `entry_tray_id` de la solicitud abierta. */
  protected readonly id = this.ctx.id;

  protected readonly tray = this.ctx.tray;
  protected readonly submit = this.ctx.submit;
  protected readonly progress = this.submit.progress;
  protected readonly peopleState = this.submit.people;
  protected readonly people = this.peopleState.resource;
  protected readonly canSubmit = this.submit.canSubmit;
  protected readonly ready = this.submit.ready;
  protected readonly formOpen = signal(false);
  /** Persona que se corrige; null al agregar una nueva. */
  protected readonly editing = signal<EntryPerson | null>(null);
  /** El solicitante corrige mientras la solicitud no esté en revisión ni cerrada. */
  protected readonly canEdit = computed(
    () => this.tray.canUpload() && !this.ctx.review.inReview() && !this.ctx.review.closed(),
  );

  protected readonly count = this.peopleState.count;
  protected readonly countText = computed(() => {
    const n = this.count();
    const disabled = this.peopleState.disabledCount();
    const total = `${n} ${n === 1 ? 'persona registrada' : 'personas registradas'}`;
    if (!disabled) return total;
    return `${total} · ${disabled} ${disabled === 1 ? 'deshabilitada' : 'deshabilitadas'}`;
  });

  /** Solo el Gestor deshabilita/habilita personas, en cualquier estado de la solicitud (también aprobada). */
  protected readonly canToggle = computed(
    () => this.tray.detail.value()?.perfil === TRAY_PROFILE.PROFILE_GESTOR,
  );
  /** Ids marcados en la lista. */
  protected readonly selected = signal<readonly string[]>([]);
  private readonly selectedPeople = computed(() => {
    const ids = new Set(this.selected());
    return this.peopleState.people().filter((person) => ids.has(person.id));
  });
  /** Cada acción envía solo los ids que cambian de estado. */
  protected readonly toDisable = computed(() =>
    this.selectedPeople().filter((person) => !person.deshabilitada),
  );
  protected readonly toEnable = computed(() =>
    this.selectedPeople().filter((person) => person.deshabilitada),
  );
  protected readonly action = signal<ToggleAction | null>(null);
  protected readonly actionBusy = signal(false);
  protected readonly actionTexts = computed(() => {
    const action = this.action() ?? 'disable';
    const people = action === 'disable' ? this.toDisable() : this.toEnable();
    const base = action === 'disable' ? MODAL_TEXTS.disablePeople : MODAL_TEXTS.enablePeople;
    const names = people.map((person) => fullName(person.persona)).filter(Boolean);
    const who = names.length === 1 ? names[0] : `${people.length} personas`;
    return { ...base, description: `${who}. ${base.description}` };
  });
  protected readonly description = computed(() => {
    if (!this.tray.canUpload()) return 'Personas que ingresarán con esta solicitud.';
    return this.count() && !this.people.isLoading()
      ? `Personas que ingresarán · ${this.peopleState.summary()}`
      : 'Registra a las personas que ingresarán a las instalaciones.';
  });

  protected confirmAction(): void {
    const action = this.action();
    if (!action) return;
    const people = action === 'disable' ? this.toDisable() : this.toEnable();
    const texts = action === 'disable' ? MODAL_TEXTS.disablePeople : MODAL_TEXTS.enablePeople;
    if (!people.length) return;
    this.actionBusy.set(true);
    this.repository
      .setDisabled(
        this.id(),
        people.map((person) => person.id),
        action === 'disable',
      )
      .subscribe({
        next: () => {
          this.actionBusy.set(false);
          this.action.set(null);
          this.selected.set([]);
          this.toast.success(texts.success);
          this.people.reload();
        },
        error: () => {
          this.actionBusy.set(false);
          this.toast.error(texts.error);
        },
      });
  }

  /** Abre el formulario para agregar (null) o para corregir a una persona. */
  protected openForm(person: EntryPerson | null): void {
    this.editing.set(person);
    this.formOpen.set(true);
  }

  protected onSaved(): void {
    const texts = this.editing() ? MODAL_TEXTS.editPerson : MODAL_TEXTS.addPerson;
    this.toast.success(texts.success);
    this.ctx.pendingSend.markChanged();
    this.people.reload();
  }
}
