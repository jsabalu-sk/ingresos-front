import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { AuthService } from '@core/auth/auth.service';
import { tenantResource } from '@core/tenant/tenant-resource';
import { ButtonComponent, EmptyStateComponent, SkeletonComponent } from '@shared/ui';
import { EntryExtensionRepository } from '../../data/entry-extension.repository';
import { extensionDecisionState } from '../../data/extension-decision-state';
import { canRequestExtension } from '../../models/entry-extension.model';
import { ExtensionListComponent } from '../extension-list/extension-list.component';
import { ExtensionRequestModalComponent } from '../extension-request-modal/extension-request-modal.component';
import { ReviewCommentModalComponent } from '../review-comment-modal/review-comment-modal.component';

/** Ampliaciones de una solicitud: historial, pedir una nueva fecha fin y, para Administración, decidirlas. */
@Component({
  selector: 'app-entry-extensions-panel',
  imports: [
    ButtonComponent,
    EmptyStateComponent,
    SkeletonComponent,
    ExtensionListComponent,
    ExtensionRequestModalComponent,
    ReviewCommentModalComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block min-w-0' },
  templateUrl: './entry-extensions-panel.component.html',
})
export class EntryExtensionsPanelComponent {
  private readonly repository = inject(EntryExtensionRepository);
  private readonly auth = inject(AuthService);

  /** `entry_request_id` de la solicitud (no el id de bandeja). */
  readonly requestId = input.required<string>();
  readonly requestStatus = input.required<string>();
  /** Fecha fin vigente de la solicitud. */
  readonly currentEnd = input<string | null>(null);
  /** Si quien mira puede pedir ampliaciones; además se revisa el estado de la solicitud. */
  readonly allowRequest = input(false, { transform: booleanAttribute });
  /** Se pidió o decidió una ampliación: la fecha fin de la solicitud pudo cambiar. */
  readonly changed = output<void>();

  protected readonly extensions = tenantResource({
    params: () => this.requestId() || undefined,
    stream: (id) => this.repository.forRequest(id),
  });
  protected readonly items = computed(() => this.extensions.value() ?? []);

  /** Se puede pedir si la solicitud no está rechazada ni tiene otra ampliación pendiente. */
  protected readonly canRequest = computed(
    () =>
      this.allowRequest() &&
      !!this.requestId() &&
      this.extensions.value() !== undefined &&
      canRequestExtension(this.requestStatus(), this.items()),
  );
  protected readonly canDecide = computed(() => this.auth.can('extensionReview'));

  protected readonly requesting = signal(false);
  protected readonly decision = extensionDecisionState(() => this.refresh());

  /** Tras pedir o decidir: recarga la lista y avisa para recargar la solicitud. */
  protected refresh(): void {
    this.extensions.reload();
    this.changed.emit();
  }
}
