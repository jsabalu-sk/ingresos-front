import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  model,
  signal,
  untracked,
} from '@angular/core';
import { MODAL_TEXTS, ModalTexts } from '@core/config/modal-texts';
import { ApiError } from '@core/models';
import { ToastService } from '@core/services/toast.service';
import {
  BadgeComponent,
  ButtonComponent,
  EmptyStateComponent,
  FormFieldComponent,
  ModalComponent,
  SelectComponent,
  SkeletonComponent,
  toSelectOptions,
} from '@shared/ui';
import { forkJoin } from 'rxjs';
import { UsersRepository } from '../../data/users.repository';
import { SystemUser, UserRole } from '../../models/system-user.model';

/** Modal "Roles": muestra los roles activos del usuario y asigna uno del catálogo. */
@Component({
  selector: 'app-user-roles-modal',
  imports: [
    ModalComponent,
    FormFieldComponent,
    BadgeComponent,
    ButtonComponent,
    EmptyStateComponent,
    SkeletonComponent,
    SelectComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './user-roles-modal.component.html',
})
export class UserRolesModalComponent {
  private readonly repository = inject(UsersRepository);
  private readonly toast = inject(ToastService);

  readonly open = model(false);
  readonly user = input<SystemUser | null>(null);

  protected readonly texts = computed<ModalTexts>(() => ({
    ...MODAL_TEXTS.userRoles,
    title: `Roles de ${this.user()?.nombre ?? 'usuario'}`,
  }));

  protected readonly loading = signal(false);
  protected readonly loadError = signal(false);
  protected readonly catalog = signal<readonly UserRole[]>([]);
  protected readonly assigned = signal<readonly UserRole[]>([]);
  /** Roles del catálogo que el usuario aún no tiene. */
  protected readonly available = computed(() => {
    const owned = new Set(this.assigned().map((r) => r.id));
    return this.catalog().filter((r) => !owned.has(r.id));
  });
  protected readonly roleOptions = computed(() =>
    toSelectOptions(
      this.available(),
      (r) => r.id,
      (r) => (r.descripcion ? `${r.nombre} · ${r.descripcion}` : r.nombre),
    ),
  );
  protected readonly selected = signal('');
  protected readonly saving = signal(false);
  protected readonly errorText = signal<string | null>(null);

  constructor() {
    // Cada vez que se abre: carga el catálogo y los roles del usuario.
    effect(() => {
      if (this.open() && this.user()?.id) untracked(() => this.load());
    });
  }

  protected load(): void {
    const id = this.user()?.id;
    if (!id) return;
    this.loading.set(true);
    this.loadError.set(false);
    this.selected.set('');
    this.errorText.set(null);
    forkJoin({ catalog: this.repository.roles(), assigned: this.repository.rolesOf(id) }).subscribe({
      next: ({ catalog, assigned }) => {
        this.catalog.set(catalog);
        this.assigned.set(assigned);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.loadError.set(true);
      },
    });
  }

  protected select(value: string): void {
    this.selected.set(value);
    this.errorText.set(null);
  }

  protected close(): void {
    if (!this.saving()) this.open.set(false);
  }

  /** Asigna el rol elegido y vuelve a leer los roles del usuario. */
  protected assign(): void {
    const id = this.user()?.id;
    const roleId = this.selected();
    if (!id || !roleId || this.saving()) return;

    this.saving.set(true);
    this.errorText.set(null);
    this.repository.assignRole(id, roleId).subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.success(MODAL_TEXTS.userRoles.success);
        this.load();
      },
      error: (error: ApiError) => {
        this.saving.set(false);
        this.errorText.set(
          error.status === 400 && error.message ? error.message : MODAL_TEXTS.userRoles.error,
        );
      },
    });
  }
}
