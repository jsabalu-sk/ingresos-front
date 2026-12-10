import { Injectable, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';
import { entryReviewState } from './entry-review-state';
import { entrySubmitState } from './entry-submit-state';
import { entryTrayState } from './entry-tray-state';

/**
 * Estado de la solicitud abierta (/solicitudes/:id y sus pestañas): lo crea la vista de detalle y lo comparten
 * Requisitos, Personas, Etapas e Historial, así cada dato se pide una sola vez.
 */
@Injectable()
export class EntryTrayContext {
  private readonly route = inject(ActivatedRoute);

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
}
