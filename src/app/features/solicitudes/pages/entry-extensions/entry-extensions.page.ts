import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { AuthService } from '@core/auth/auth.service';
import { TRAY_PROFILE } from '@core/config/profiles';
import { tenantResource } from '@core/tenant/tenant-resource';
import { ButtonComponent, EmptyStateComponent, SkeletonComponent } from '@shared/ui';
import { ExtensionListComponent } from '../../components/extension-list/extension-list.component';
import { ExtensionRequestModalComponent } from '../../components/extension-request-modal/extension-request-modal.component';
import { ReviewCommentModalComponent } from '../../components/review-comment-modal/review-comment-modal.component';
import { EntryExtensionRepository } from '../../data/entry-extension.repository';
import { EntryTrayContext } from '../../data/entry-tray-context';
import { extensionDecisionState } from '../../data/extension-decision-state';
import { canRequestExtension } from '../../models/entry-extension.model';

/** P-21 · Ampliaciones de la solicitud: historial, pedir una nueva fecha fin y, para Gestión, decidirlas. */
@Component({
  selector: 'app-entry-extensions-page',
  imports: [
    ButtonComponent,
    EmptyStateComponent,
    SkeletonComponent,
    ExtensionListComponent,
    ExtensionRequestModalComponent,
    ReviewCommentModalComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
  templateUrl: './entry-extensions.page.html',
})
export class EntryExtensionsPage {
  private readonly repository = inject(EntryExtensionRepository);
  private readonly auth = inject(AuthService);
  private readonly ctx = inject(EntryTrayContext);

  protected readonly tray = this.ctx.tray;
  /** Las ampliaciones van por `entry_request_id`, no por el id de bandeja. */
  protected readonly requestId = computed(() => this.tray.detail.value()?.requestId ?? '');
  protected readonly extensions = tenantResource({
    params: () => this.requestId() || undefined,
    stream: (id) => this.repository.forRequest(id),
  });
  protected readonly items = computed(() => this.extensions.value() ?? []);

  /** Pide la ampliación el Responsable de la solicitud, si no está rechazada ni tiene otra pendiente. */
  protected readonly canRequest = computed(() => {
    const request = this.tray.detail.value();
    if (!request?.requestId || this.extensions.value() === undefined) return false;
    return (
      request.perfil === TRAY_PROFILE.PROFILE_RESPONSIBLE &&
      canRequestExtension(this.ctx.review.estado(), this.items())
    );
  });
  protected readonly canDecide = computed(() => this.auth.can('extensionReview'));

  protected readonly requesting = signal(false);
  protected readonly decision = extensionDecisionState(() => this.refresh());

  /** Tras pedir o decidir: la lista y la solicitud (la fecha fin cambia al aprobar). */
  protected refresh(): void {
    this.extensions.reload();
    this.tray.detail.reload();
  }
}
