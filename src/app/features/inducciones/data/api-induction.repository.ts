import { inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import { asList } from '@core/data/json-utils';
import { Id } from '@core/models';
import { Induction, InductionEvaluation, NewInduction } from '../models/induction.model';
import {
  AddEvidenceDto,
  AddToEvaluationDto,
  CreateInductionDto,
  toAddToEvaluationDto,
  toCreateInductionDto,
  toInduction,
  toInductionDetail,
} from './induction-mappers';
import { InductionRepository } from './induction.repository';

const RESOURCE = 'induction';

export class ApiInductionRepository implements InductionRepository {
  private readonly api = inject(ApiService);

  list(): Observable<readonly Induction[]> {
    return this.api.get<unknown>(RESOURCE).pipe(map((body) => asList(body).map(toInduction)));
  }

  getById(id: Id): Observable<Induction> {
    return this.api
      .get<unknown>(`${RESOURCE}/${encodeURIComponent(id)}`)
      .pipe(map((body) => toInductionDetail(body, id)));
  }

  create(induction: NewInduction): Observable<void> {
    return this.api
      .post<unknown, CreateInductionDto>(RESOURCE, toCreateInductionDto(induction))
      .pipe(map(() => undefined));
  }

  addEvidence(id: Id, fileId: Id): Observable<void> {
    return this.api
      .post<unknown, AddEvidenceDto>(`${RESOURCE}/add-evidence`, {
        induction_id: id,
        file_id: fileId,
      })
      .pipe(map(() => undefined));
  }

  saveEvaluation(id: Id, evaluation: InductionEvaluation): Observable<void> {
    return this.api
      .post<unknown, AddToEvaluationDto>(
        `${RESOURCE}/add-to-evaluation`,
        toAddToEvaluationDto(id, evaluation),
      )
      .pipe(map(() => undefined));
  }

  finishEvaluation(id: Id): Observable<void> {
    return this.api
      .post<unknown>(`${RESOURCE}/send-evaluation/${encodeURIComponent(id)}`, {})
      .pipe(map(() => undefined));
  }
}
