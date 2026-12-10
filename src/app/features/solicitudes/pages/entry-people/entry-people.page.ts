import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MODAL_TEXTS } from '@core/config/modal-texts';
import { ToastService } from '@core/services/toast.service';
import { ButtonComponent, EmptyStateComponent, SkeletonComponent } from '@shared/ui';
import { AddPersonModalComponent } from '../../components/add-person-modal/add-person-modal.component';
import { EntryPeopleListComponent } from '../../components/entry-people-list/entry-people-list.component';
import { EntryTrayContext } from '../../data/entry-tray-context';

/** P-11 · Personas que ingresarán: lista con el avance de sus requisitos y alta de personas. */
@Component({
  selector: 'app-entry-people-page',
  imports: [
    ButtonComponent,
    EmptyStateComponent,
    SkeletonComponent,
    AddPersonModalComponent,
    EntryPeopleListComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
  templateUrl: './entry-people.page.html',
})
export class EntryPeoplePage {
  private readonly toast = inject(ToastService);

  /** Estado compartido con la vista de la solicitud. */
  private readonly ctx = inject(EntryTrayContext);
  /** `entry_tray_id` de la solicitud abierta. */
  protected readonly id = this.ctx.id;

  protected readonly tray = this.ctx.tray;
  protected readonly review = this.ctx.review;
  protected readonly submit = this.ctx.submit;
  protected readonly progress = this.submit.progress;
  protected readonly peopleState = this.submit.people;
  protected readonly people = this.peopleState.resource;
  protected readonly canSubmit = this.submit.canSubmit;
  protected readonly ready = this.submit.ready;
  protected readonly addOpen = signal(false);

  protected readonly count = this.peopleState.count;
  protected readonly countText = computed(() => {
    const n = this.count();
    return `${n} ${n === 1 ? 'persona registrada' : 'personas registradas'}`;
  });
  protected readonly description = computed(() => {
    if (!this.tray.canUpload()) return 'Personas que ingresarán con esta solicitud.';
    return this.count() && !this.people.isLoading()
      ? `Personas que ingresarán · ${this.peopleState.summary()}`
      : 'Registra a las personas que ingresarán a las instalaciones.';
  });

  protected onSaved(): void {
    this.toast.success(MODAL_TEXTS.addPerson.success);
    this.people.reload();
  }
}
