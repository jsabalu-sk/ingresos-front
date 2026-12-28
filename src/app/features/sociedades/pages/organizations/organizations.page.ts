import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { MODAL_TEXTS } from '@core/config/modal-texts';
import { Location, LocationRepository, Organization } from '@core/locations';
import { ToastService } from '@core/services/toast.service';
import { tenantResource } from '@core/tenant/tenant-resource';
import {
  ButtonComponent,
  CardComponent,
  EmptyStateComponent,
  IconComponent,
  PageTitleComponent,
  SkeletonComponent,
} from '@shared/ui';
import {
  LocationFormKind,
  LocationFormModalComponent,
} from '../../components/location-form-modal/location-form-modal.component';

/** Sociedad con sus sedes, para la lista desplegable. */
interface OrganizationGroup {
  readonly organization: Organization;
  readonly locations: readonly Location[];
}

@Component({
  selector: 'app-organizations-page',
  imports: [
    PageTitleComponent,
    ButtonComponent,
    CardComponent,
    EmptyStateComponent,
    IconComponent,
    SkeletonComponent,
    LocationFormModalComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-5' },
  templateUrl: './organizations.page.html',
})
export class OrganizationsPage {
  private readonly repository = inject(LocationRepository);
  private readonly toast = inject(ToastService);

  protected readonly catalog = tenantResource({
    stream: () =>
      forkJoin({
        organizations: this.repository.organizations(),
        locations: this.repository.locations(),
      }),
  });

  protected readonly organizations = computed(() => this.catalog.value()?.organizations ?? []);
  protected readonly groups = computed<readonly OrganizationGroup[]>(() => {
    const locations = this.catalog.value()?.locations ?? [];
    return this.organizations().map((organization) => ({
      organization,
      locations: locations.filter((l) => l.organizationId === organization.id),
    }));
  });

  protected readonly totalLabel = computed(
    () =>
      `${this.countLabel(this.organizations().length, 'sociedad', 'sociedades')} · ${this.countLabel(this.catalog.value()?.locations.length ?? 0, 'sede')}`,
  );

  /** Sociedades contraídas (por defecto todas desplegadas). */
  protected readonly collapsed = signal<ReadonlySet<string>>(new Set());

  protected readonly modalOpen = signal(false);
  protected readonly modalKind = signal<LocationFormKind>('organization');
  protected readonly modalOrganizationId = signal<string | null>(null);

  protected countLabel(count: number, one: string, many = `${one}s`): string {
    return `${count} ${count === 1 ? one : many}`;
  }

  protected toggle(id: string): void {
    this.collapsed.update((ids) => {
      const next = new Set(ids);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  /** Abre el modal; al crear una sede se puede preseleccionar su sociedad. */
  protected openModal(kind: LocationFormKind, organizationId: string | null = null): void {
    this.modalKind.set(kind);
    this.modalOrganizationId.set(organizationId);
    this.modalOpen.set(true);
  }

  protected onSaved(kind: LocationFormKind): void {
    this.toast.success(
      (kind === 'organization' ? MODAL_TEXTS.newOrganization : MODAL_TEXTS.newLocation).success,
    );
    this.catalog.reload();
  }
}
