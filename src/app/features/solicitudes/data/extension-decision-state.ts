import { computed, effect, inject, signal } from '@angular/core';
import { MODAL_TEXTS, ModalTexts } from '@core/config/modal-texts';
import { FormatService } from '@core/format/format.service';
import { ApiError } from '@core/models';
import { ToastService } from '@core/services/toast.service';
import { submitErrorMessage } from '@shared/forms/submit-state';
import { EntryExtension, ExtensionDecision } from '../models/entry-extension.model';
import { EntryExtensionRepository } from './entry-extension.repository';

const DECISION_ERROR = 'No se pudo registrar la decisión. Inténtalo de nuevo.';

/** Aprobar o rechazar una ampliación con comentario: abre el modal, llama al servicio y avisa con `done`. */
export function extensionDecisionState(done: () => void) {
  const repository = inject(EntryExtensionRepository);
  const toast = inject(ToastService);
  const format = inject(FormatService);

  const target = signal<{ extension: EntryExtension; decision: ExtensionDecision } | null>(null);
  const open = signal(false);
  const saving = signal(false);
  const texts = computed<ModalTexts>(() =>
    target()?.decision === 'REJECTED' ? MODAL_TEXTS.rejectExtension : MODAL_TEXTS.approveExtension,
  );

  /** Qué se decide, bajo el título del modal. */
  const subject = computed(() => {
    const extension = target()?.extension;
    if (!extension) return '';
    const day = format.date(extension.finSolicitada) || '—';
    return extension.numero
      ? `${extension.numero} · nueva fecha fin ${day}`
      : `Nueva fecha fin ${day}`;
  });

  // Al cerrar el modal (Cancelar o X) se olvida la ampliación elegida.
  effect(() => {
    if (!open() && !saving()) target.set(null);
  });

  return {
    target,
    open,
    saving,
    texts,
    subject,
    start(extension: EntryExtension, decision: ExtensionDecision): void {
      target.set({ extension, decision });
      open.set(true);
    },
    confirm(comment: string): void {
      const current = target();
      if (!current || saving()) return;
      const success = texts().success;
      saving.set(true);
      repository.decide(current.extension.id, current.decision, comment).subscribe({
        next: () => {
          saving.set(false);
          open.set(false);
          if (success) toast.success(success);
          done();
        },
        error: (error: ApiError) => {
          saving.set(false);
          // El backend puede negar la decisión (otra persona ya la tomó, sin permiso…): se muestra su motivo.
          toast.error(
            submitErrorMessage(error, DECISION_ERROR, [400, 403, 409, 422]) ?? DECISION_ERROR,
          );
        },
      });
    },
  };
}

export type ExtensionDecisionState = ReturnType<typeof extensionDecisionState>;
