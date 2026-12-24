import { DOCUMENT, Injectable, effect, inject, untracked } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { fromEvent, map, throttleTime } from 'rxjs';
import { NotificationCenterService } from '@core/notifications';
import { entryPendingSend } from './entry-pending-send';
import { entryReviewState } from './entry-review-state';
import { entrySubmitState } from './entry-submit-state';
import { entryTrayState } from './entry-tray-state';

/** Pausa mínima entre recargas al volver a la ventana. */
const REFRESH_INTERVAL_MS = 30_000;

/**
 * Estado de la solicitud abierta (/solicitudes/:id y sus pestañas): lo crea la vista de detalle y lo comparten
 * Requisitos, Personas, Etapas e Historial, así cada dato se pide una sola vez.
 */
@Injectable()
export class EntryTrayContext {
  private readonly route = inject(ActivatedRoute);
  private readonly document = inject(DOCUMENT);
  private readonly notifications = inject(NotificationCenterService);

  /** `entry_tray_id` de la URL. */
  readonly id = toSignal(this.route.paramMap.pipe(map((p) => p.get('id') ?? '')), {
    initialValue: this.route.snapshot.paramMap.get('id') ?? '',
  });
  readonly tray = entryTrayState(() => this.id());
  readonly review = entryReviewState(this.tray);
  /** Avance, personas, "Enviar a revisión" y la decisión del revisor. */
  readonly submit = entrySubmitState(this.tray, this.review, () => this.id());
  readonly progress = this.submit.progress;
  readonly people = this.submit.people;
  readonly decision = this.submit.decision;
  /** Lo que falta enviar, para avisar al salir. */
  readonly pendingSend = entryPendingSend(this.tray, this.review, this.submit, () => this.id());

  constructor() {
    // Otra persona pudo reenviar o revisar: se recarga al volver a la ventana y al llegar un aviso.
    fromEvent(this.document.defaultView ?? this.document, 'focus')
      .pipe(throttleTime(REFRESH_INTERVAL_MS), takeUntilDestroyed())
      .subscribe(() => this.refresh());
    let first = true;
    effect(() => {
      this.notifications.changes();
      if (!first) untracked(() => this.refresh());
      first = false;
    });
  }

  /** Vuelve a leer estado, etapas, documentos y personas; con un modal abierto no, para no perder lo escrito. */
  private refresh(): void {
    if (this.document.querySelector('[role="dialog"], dialog[open]')) return;
    this.review.reload();
    this.tray.documents.reload();
    this.people.resource.reload();
  }
}
