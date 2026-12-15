import { Observable } from 'rxjs';
import { Id } from '@core/models';
import { Induction, InductionEvaluation, NewInduction } from '../models/induction.model';

export abstract class InductionRepository {
  abstract list(): Observable<readonly Induction[]>;
  abstract getById(id: Id): Observable<Induction>;
  abstract create(induction: NewInduction): Observable<void>;
  /** Asocia a la inducción un archivo ya subido. */
  abstract addEvidence(id: Id, fileId: Id): Observable<void>;
  /** Guarda horas, resultado y comentario; la inducción sigue abierta. */
  abstract saveEvaluation(id: Id, evaluation: InductionEvaluation): Observable<void>;
  /** Cierra la evaluación guardada: la inducción queda completada. */
  abstract finishEvaluation(id: Id): Observable<void>;
}
