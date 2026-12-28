import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { APP_PATHS } from '@core/config/app-paths';
import { MODAL_TEXTS } from '@core/config/modal-texts';
import { isTrayProfile, trayProfileLabel } from '@core/config/profiles';
import { FormatService } from '@core/format/format.service';
import { ToastService } from '@core/services/toast.service';
import { tenantResource } from '@core/tenant/tenant-resource';
import {
  BadgeComponent,
  ButtonComponent,
  EmptyStateComponent,
  IconComponent,
  IconName,
  SkeletonComponent,
  TabItem,
  TabsComponent,
} from '@shared/ui';
import { ChangeApproverModalComponent } from '../../components/change-approver-modal/change-approver-modal.component';
import { EntryExtensionsPanelComponent } from '../../components/entry-extensions-panel/entry-extensions-panel.component';
import { EntrySummaryComponent } from '../../components/entry-summary/entry-summary.component';
import { EntryAdminRepository } from '../../data/entry-admin.repository';
import { EntryApprover, canChangeApprover } from '../../models/entry-admin.model';
import { entryStatusView, stageStatusView } from '../../models';

type DetailTab = 'approvers' | 'data' | 'extensions';

const TABS: readonly TabItem<DetailTab>[] = [
  { value: 'approvers', label: 'Aprobadores' },
  { value: 'data', label: 'Datos de la solicitud' },
  { value: 'extensions', label: 'Ampliaciones de fecha' },
];

/** Administración · detalle de una solicitud, sus aprobadores (se pueden cambiar) y sus ampliaciones. */
@Component({
  selector: 'app-entry-admin-detail-page',
  imports: [
    RouterLink,
    IconComponent,
    TabsComponent,
    ButtonComponent,
    BadgeComponent,
    EmptyStateComponent,
    SkeletonComponent,
    EntrySummaryComponent,
    EntryExtensionsPanelComponent,
    ChangeApproverModalComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
  templateUrl: './entry-admin-detail.page.html',
})
export class EntryAdminDetailPage {
  private readonly repository = inject(EntryAdminRepository);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);
  private readonly format = inject(FormatService);

  protected readonly paths = APP_PATHS;
  protected readonly tabs = TABS;
  protected readonly tab = signal<DetailTab>('approvers');
  protected readonly statusView = entryStatusView;

  /** `entry_request_id` de la URL. */
  private readonly id = toSignal(this.route.paramMap.pipe(map((p) => p.get('id') ?? '')), {
    initialValue: this.route.snapshot.paramMap.get('id') ?? '',
  });
  protected readonly entry = tenantResource({
    params: () => this.id(),
    stream: (id) => this.repository.detail(id),
  });

  /** Datos principales, siempre a la vista sobre las pestañas. */
  protected readonly highlights = computed<
    readonly { label: string; value: string; icon: IconName }[]
  >(() => {
    const request = this.entry.value()?.request;
    if (!request) return [];
    const date = (value: string | null) => this.format.date(value) || '—';
    return [
      { label: 'Proveedor', value: request.proveedor?.nombre || '—', icon: 'building' },
      { label: 'Sede', value: request.sede || '—', icon: 'building' },
      {
        label: 'Vigencia',
        value: `${date(request.inicio)} – ${date(request.fin)}`,
        icon: 'calendar',
      },
      { label: 'Responsable', value: request.responsable || '—', icon: 'users' },
    ];
  });

  protected readonly approvers = computed(() => {
    const entry = this.entry.value();
    return (entry?.approvers ?? []).map((approver) => ({
      approver,
      perfil: isTrayProfile(approver.perfil) ? trayProfileLabel(approver.perfil) : approver.perfil,
      status: stageStatusView(approver.estado),
      canChange: canChangeApprover(entry?.request.estado ?? '', approver),
    }));
  });

  /** Aprobador que se está cambiando; null con el modal cerrado. */
  protected readonly changing = signal<EntryApprover | null>(null);

  protected onSaved(): void {
    this.toast.success(MODAL_TEXTS.changeApprover.success);
    this.entry.reload();
  }
}
