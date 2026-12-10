import { Observable } from 'rxjs';
import { Id } from '@core/models';
import { Induction, InductionEvaluation, NewInduction } from '../models/induction.model';

export abstract class InductionRepository {
  abstract list(): Observable<readonly Induction[]>;
  abstract getById(id: Id): Observable<Induction>;
  abstract create(induction: NewInduction): Observable<void>;
  /** Guarda la evidencia y la evaluación; devuelve la inducción con su nuevo estado. */
  abstract saveEvaluation(id: Id, evaluation: InductionEvaluation): Observable<Induction>;
}
