import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ApproverUserRepository } from '@core/approvers';
import { MODAL_TEXTS, ModalTexts } from '@core/config/modal-texts';
import {
  APPROVER_PROFILES,
  ApproverProfile,
  isApproverProfile,
  TRAY_PROFILE,
  trayProfileLabel,
} from '@core/config/profiles';
import { LocationRepository } from '@core/locations';
import { Id } from '@core/models';
import { ToastService } from '@core/services/toast.service';
import { TenantService } from '@core/tenant/tenant.service';
import { tenantResource } from '@core/tenant/tenant-resource';
import {
  ButtonComponent,
  EmptyStateComponent,
  ModalComponent,
  PageTitleComponent,
  PaginatorComponent,
  SelectComponent,
  SkeletonComponent,
} from '@shared/ui';
import { AssignApproverModalComponent } from '../../components/assign-approver-modal/assign-approver-modal.component';
import { ApproversRepository } from '../../data/approvers.repository';
import { ApproverAssignment, ApproverQuery } from '../../models/approver.model';

const PAGE_SIZE_OPTIONS = [10, 20, 50] as const;
/** El listado exige un perfil: se abre con el Gestor. */
const DEFAULT_PROFILE: ApproverProfile = TRAY_PROFILE.PROFILE_GESTOR;
/** Aviso cuando la fila no trae `association_id` (no se puede eliminar). */
const NO_ID_HINT = 'El backend no envió el id de la asociación; no se puede eliminar.';

/** Fila lista para mostrar: nombres resueltos con las listas de usuarios y sedes si no vienen. */
interface ApproverRow {
  readonly key: string;
  /** `association_id`; sin él no se puede eliminar. */
  readonly id: Id | null;
  readonly usuario: string;
  readonly email: string;
  readonly sede: string;
  readonly sociedad: string;
  readonly perfil: string;
}

/** P-14 · Aprobadores: usuarios asociados a sedes por perfil (Gestor, Seguridad, Salud ocupacional). */
@Component({
  selector: 'app-approvers-page',
  imports: [
    PageTitleComponent,
    ButtonComponent,
    EmptyStateComponent,
    SkeletonComponent,
    PaginatorComponent,
    AssignApproverModalComponent,
    ModalComponent,
    SelectComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-5' },
  templateUrl: './approvers.page.html',
})
export class ApproversPage {
  private readonly repository = inject(ApproversRepository);
  private readonly approverUsers = inject(ApproverUserRepository);
  private readonly locationsRepo = inject(LocationRepository);
  private readonly toast = inject(ToastService);
  private readonly tenants = inject(TenantService);

  protected readonly profiles = APPROVER_PROFILES;
  protected readonly pageSizeOptions = PAGE_SIZE_OPTIONS;
  protected readonly noIdHint = NO_ID_HINT;
  protected readonly company = computed(() => this.tenants.current()?.nombre ?? '');

  protected readonly query = signal<ApproverQuery>({
    profile: DEFAULT_PROFILE,
    page: 1,
    pageSize: PAGE_SIZE_OPTIONS[0],
  });

  protected readonly assignments = tenantResource({
    params: () => this.query(),
    stream: (query) => this.repository.list(query),
  });
  protected readonly users = tenantResource({ stream: () => this.approverUsers.list() });
  protected readonly organizations = tenantResource({
    stream: () => this.locationsRepo.organizations(),
  });
  protected readonly locations = tenantResource({ stream: () => this.locationsRepo.locations() });

  protected readonly total = computed(() => this.assignments.value()?.total ?? 0);
  protected readonly rows = computed<readonly ApproverRow[]>(() => {
    const users = new Map((this.users.value() ?? []).map((u) => [String(u.id), u]));
    const locations = new Map((this.locations.value() ?? []).map((l) => [String(l.id), l]));
    const orgs = new Map((this.organizations.value() ?? []).map((o) => [String(o.id), o]));
    return (this.assignments.value()?.items ?? []).map((a, index) =>
      this.toRow(a, index, users, locations, orgs),
    );
  });

  protected readonly assignOpen = signal(false);

  /** Asociación a eliminar; null con el modal cerrado. */
  protected readonly deleting = signal<ApproverRow | null>(null);
  protected readonly removing = signal(false);
  protected readonly deleteTexts = computed<ModalTexts>(() => {
    const row = this.deleting();
    return {
      ...MODAL_TEXTS.deleteApprover,
      title: `¿Quitar a ${row?.usuario ?? 'este usuario'} de ${row?.sede ?? 'la sede'}?`,
      description: `Dejará de aprobar como ${row?.perfil ?? 'aprobador'} en esa sede. No se puede deshacer.`,
    };
  });

  /** Filtra por perfil y vuelve a la primera página. */
  protected filterProfile(value: string): void {
    if (!isApproverProfile(value)) return;
    this.query.update((q) => ({ ...q, profile: value, page: 1 }));
  }

  protected goToPage(page: number): void {
    this.query.update((q) => ({ ...q, page }));
  }

  protected changePageSize(pageSize: number): void {
    this.query.update((q) => ({ ...q, pageSize, page: 1 }));
  }

  /** Tras asociar, muestra el perfil recién asociado (o recarga si ya estaba filtrado por él). */
  protected onSaved(profile: ApproverProfile): void {
    this.toast.success(MODAL_TEXTS.assignApprover.success);
    if (this.query().profile === profile) this.assignments.reload();
    else this.query.update((q) => ({ ...q, profile, page: 1 }));
  }

  /** Elimina la asociación confirmada; si era la última de la página, vuelve a la anterior. */
  protected remove(): void {
    const row = this.deleting();
    if (!row?.id || this.removing()) return;

    this.removing.set(true);
    this.repository.remove(row.id).subscribe({
      next: () => {
        this.removing.set(false);
        this.deleting.set(null);
        this.toast.success(MODAL_TEXTS.deleteApprover.success);
        const { page } = this.query();
        if (this.rows().length === 1 && page > 1) this.goToPage(page - 1);
        else this.assignments.reload();
      },
      error: () => {
        this.removing.set(false);
        this.toast.error(MODAL_TEXTS.deleteApprover.error);
      },
    });
  }

  private toRow(
    a: ApproverAssignment,
    index: number,
    users: ReadonlyMap<string, { nombre: string; email: string }>,
    locations: ReadonlyMap<string, { nombre: string; organizationId: string | number }>,
    orgs: ReadonlyMap<string, { nombre: string }>,
  ): ApproverRow {
    const user = users.get(String(a.usuarioId));
    const location = locations.get(String(a.locationId));
    return {
      key: a.id ? String(a.id) : `${a.usuarioId}-${a.locationId}-${a.profile}-${index}`,
      id: a.id,
      usuario: a.usuarioNombre ?? user?.nombre ?? String(a.usuarioId || '—'),
      email: a.usuarioEmail ?? user?.email ?? '',
      sede: a.locationNombre ?? location?.nombre ?? String(a.locationId || '—'),
      sociedad:
        a.organizacionNombre ??
        (location ? (orgs.get(String(location.organizationId))?.nombre ?? '—') : '—'),
      perfil: isApproverProfile(a.profile) ? trayProfileLabel(a.profile) : a.profile || '—',
    };
  }
}
