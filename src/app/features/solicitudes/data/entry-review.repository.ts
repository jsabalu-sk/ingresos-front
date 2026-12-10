import { Observable } from 'rxjs';
import { ReviewTarget } from '../models/entry-request.model';

/**
 * Envío de la solicitud. El estado y las etapas se leen siempre del backend (`entry-trays/info`, `entry-trays/cicle`).
 */
export abstract class EntryReviewRepository {
  /** Envía la bandeja (`entry-trays/send`): el solicitante a revisión y cada revisor su revisión. */
  abstract submit(target: ReviewTarget): Observable<void>;
}
