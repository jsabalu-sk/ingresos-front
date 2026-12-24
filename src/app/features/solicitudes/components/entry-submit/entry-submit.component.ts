import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { MODAL_TEXTS, ModalTexts } from '@core/config/modal-texts';
import { ApiError } from '@core/models';
import { ToastService } from '@core/services/toast.service';
import { ButtonComponent, ModalComponent } from '@shared/ui';
import { EntryReviewState } from '../../data/entry-review-state';

/** Botón "Enviar a revisión" (o "Reenviar"): avisa si faltan requisitos o confirma y envía. */
@Component({
  selector: 'app-entry-submit',
  imports: [ButtonComponent, ModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './entry-submit.component.html',
})
export class EntrySubmitComponent {
  private readonly toast = inject(ToastService);

  readonly review = input.required<EntryReviewState>();
  /** Requisitos obligatorios completos. */
  readonly ready = input.required<boolean>();
  readonly label = input('Enviar a revisión');
  /** Textos de confirmación y de "falta algo" (solicitante o revisor). */
  readonly confirmTexts = input<ModalTexts>(MODAL_TEXTS.submitRequest);
  readonly blockedTexts = input<ModalTexts>(MODAL_TEXTS.submitBlocked);
  readonly submitted = output<void>();

  protected readonly modals = MODAL_TEXTS;
  protected readonly confirmOpen = signal(false);
  protected readonly blockedOpen = signal(false);
  protected readonly sending = signal(false);

  /** Confirma el envío o avisa qué falta; también lo abre el aviso al salir. */
  start(): void {
    if (this.ready()) this.confirmOpen.set(true);
    else this.blockedOpen.set(true);
  }

  protected send(): void {
    const review = this.review();
    const target = review.target();
    if (!target || this.sending()) return;
    this.sending.set(true);
    review.requests.send(target.trayId).subscribe({
      next: () => {
        this.sending.set(false);
        this.confirmOpen.set(false);
        const success = this.confirmTexts().success;
        if (success) this.toast.success(success);
        review.reload();
        this.submitted.emit();
      },
      error: (error: ApiError) => {
        this.sending.set(false);
        this.toast.error(error.message || 'No se pudo enviar la solicitud.');
      },
    });
  }
}
