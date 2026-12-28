import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MODAL_TEXTS, ModalTexts } from '@core/config/modal-texts';
import { FormatService } from '@core/format/format.service';
import { ToastService } from '@core/services/toast.service';
import { TenantService } from '@core/tenant/tenant.service';
import { tenantResource } from '@core/tenant/tenant-resource';
import {
  LocationAssignmentsModalComponent,
  LocationOwner,
} from '@shared/locations/location-assignments-modal/location-assignments-modal.component';
import {
  ButtonComponent,
  CardComponent,
  EmptyStateComponent,
  IconComponent,
  InputGroupComponent,
  ModalComponent,
  PageTitleComponent,
  SkeletonComponent,
} from '@shared/ui';
import { UserFormModalComponent } from '../../components/user-form-modal/user-form-modal.component';
import { UserRolesModalComponent } from '../../components/user-roles-modal/user-roles-modal.component';
import { UsersRepository } from '../../data/users.repository';
import { SystemUser } from '../../models/system-user.model';

/** Aviso cuando el backend no envía el id del usuario (no se puede editar ni eliminar). */
const NO_ID_HINT = 'El servicio aún no envía el id de este usuario.';

/** Texto para comparar: sin tildes, mayúsculas ni espacios de los lados. */
function plainText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

@Component({
  selector: 'app-users-page',
  imports: [
    PageTitleComponent,
    ButtonComponent,
    CardComponent,
    EmptyStateComponent,
    IconComponent,
    InputGroupComponent,
    SkeletonComponent,
    ModalComponent,
    UserFormModalComponent,
    UserRolesModalComponent,
    LocationAssignmentsModalComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-5' },
  templateUrl: './users.page.html',
})
export class UsersPage {
  private readonly repository = inject(UsersRepository);
  private readonly toast = inject(ToastService);
  private readonly tenants = inject(TenantService);
  private readonly format = inject(FormatService);

  protected readonly noIdHint = NO_ID_HINT;
  protected readonly company = computed(() => this.tenants.current()?.nombre ?? '');

  protected readonly users = tenantResource({ stream: () => this.repository.list() });
  protected readonly search = signal('');
  /** Usuarios que coinciden con la búsqueda (el servicio los envía todos). */
  protected readonly items = computed(() => {
    const users = this.users.value() ?? [];
    const text = plainText(this.search());
    if (!text) return users;
    return users.filter((user) =>
      plainText(`${user.nombre} ${user.email} ${this.documents(user)}`).includes(text),
    );
  });

  protected readonly formOpen = signal(false);
  /** null: crear; un usuario: editarlo. */
  protected readonly editing = signal<SystemUser | null>(null);

  /** Usuario cuyos roles se ven/asignan; null con el modal cerrado. */
  protected readonly rolesOf = signal<SystemUser | null>(null);

  /** Sedes del usuario (`users/{id}/locations`) para el modal compartido. */
  protected readonly locationSource = this.repository.locations;
  protected readonly locationsOf = signal<LocationOwner | null>(null);

  protected readonly deleting = signal<SystemUser | null>(null);
  protected readonly removing = signal(false);
  protected readonly deleteTexts = computed<ModalTexts>(() => ({
    ...MODAL_TEXTS.deleteUser,
    title: `¿Eliminar a ${this.deleting()?.nombre ?? 'este usuario'}?`,
    description: `Esta acción eliminará al usuario de ${this.company() || 'la empresa'}. No se puede deshacer.`,
  }));

  protected dateTime(value: string | null): string {
    return this.format.dateTime(value) || '—';
  }

  /** Documentos como "DNI 12345678"; guion si no tiene. */
  protected documents(user: SystemUser): string {
    return user.documentos.map((d) => `${d.tipo} ${d.numero}`.trim()).join(', ') || '—';
  }

  protected openLocations(user: SystemUser): void {
    if (user.id) this.locationsOf.set({ id: user.id, nombre: user.nombre, detalle: user.email });
  }

  protected openCreate(): void {
    this.editing.set(null);
    this.formOpen.set(true);
  }

  protected openEdit(user: SystemUser): void {
    this.editing.set(user);
    this.formOpen.set(true);
  }

  protected onSaved(): void {
    this.toast.success(this.editing() ? MODAL_TEXTS.editUser.success : MODAL_TEXTS.newUser.success);
    this.users.reload();
  }

  /** Elimina el usuario confirmado. */
  protected remove(): void {
    const user = this.deleting();
    if (!user?.id || this.removing()) return;

    this.removing.set(true);
    this.repository.remove(user.id).subscribe({
      next: () => {
        this.removing.set(false);
        this.deleting.set(null);
        this.toast.success(MODAL_TEXTS.deleteUser.success);
        this.users.reload();
      },
      error: () => {
        this.removing.set(false);
        this.toast.error(MODAL_TEXTS.deleteUser.error);
      },
    });
  }
}
