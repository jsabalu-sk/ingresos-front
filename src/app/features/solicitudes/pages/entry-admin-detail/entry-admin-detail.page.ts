import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { APP_PATHS } from '@core/config/app-paths';
import { DATA_SOURCES } from '@core/config/data-sources';
import { MODAL_TEXTS } from '@core/config/modal-texts';
import { isTrayProfile, trayProfileLabel } from '@core/config/profiles';
import { ToastService } from '@core/services/toast.service';
import { tenantResource } from '@core/tenant/tenant-resource';
import {
  BadgeComponent,
  BreadcrumbComponent,
  ButtonComponent,
  EmptyStateComponent,
  SkeletonComponent,
} from '@shared/ui';
import { ChangeApproverModalComponent } from '../../components/change-approver-modal/change-approver-modal.component';
import { EntrySummaryComponent } from '../../components/entry-summary/entry-summary.component';
import { SampleDataNoteComponent } from '../../components/sample-data-note/sample-data-note.component';
import { EntryAdminRepository } from '../../data/entry-admin.repository';
import { EntryApprover, canChangeApprover } from '../../models/entry-admin.model';
import { entryStatusView, stageStatusView } from '../../models/entry-request.model';

/** Administración · detalle de una solicitud y sus aprobadores, que se pueden cambiar por otra persona. */
@Component({
  selector: 'app-entry-admin-detail-page',
  imports: [
    RouterLink,
    BreadcrumbComponent,
    ButtonComponent,
    BadgeComponent,
    EmptyStateComponent,
    SkeletonComponent,
    EntrySummaryComponent,
    ChangeApproverModalComponent,
    SampleDataNoteComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
  templateUrl: './entry-admin-detail.page.html',
})
export class EntryAdminDetailPage {
  private readonly repository = inject(EntryAdminRepository);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);

  protected readonly paths = APP_PATHS;
  protected readonly source = DATA_SOURCES.ENTRY_ADMIN;
  protected readonly breadcrumb = [
    { label: 'Administración', route: APP_PATHS.requestAdmin },
    { label: 'Detalle de solicitud' },
  ];
  protected readonly statusView = entryStatusView;

  /** `entry_request_id` de la URL. */
  private readonly id = toSignal(this.route.paramMap.pipe(map((p) => p.get('id') ?? '')), {
    initialValue: this.route.snapshot.paramMap.get('id') ?? '',
  });
  protected readonly entry = tenantResource({
    params: () => this.id(),
    stream: (id) => this.repository.detail(id),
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
