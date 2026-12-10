import { inject } from '@angular/core';
import { Observable, map, throwError } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import { asList } from '@core/data/json-utils';
import { ApiError, Id } from '@core/models';
import { Induction, InductionEvaluation, NewInduction } from '../models/induction.model';
import { CreateInductionDto, toCreateInductionDto, toInduction } from './induction-mappers';
import { InductionRepository } from './induction.repository';

const RESOURCE = 'induction';

export class ApiInductionRepository implements InductionRepository {
  private readonly api = inject(ApiService);

  list(): Observable<readonly Induction[]> {
    return this.api.get<unknown>(RESOURCE).pipe(map((body) => asList(body).map(toInduction)));
  }

  // El backend no tiene GET /induction/:id: se busca en el listado.
  getById(id: Id): Observable<Induction> {
    return this.list().pipe(
      map((items) => {
        const found = items.find((i) => i.id === id);
        if (!found) {
          const error: ApiError = { status: 404, message: 'No se encontró la inducción.' };
          throw error;
        }
        return found;
      }),
    );
  }

  create(induction: NewInduction): Observable<void> {
    return this.api
      .post<unknown, CreateInductionDto>(RESOURCE, toCreateInductionDto(induction))
      .pipe(map(() => undefined));
  }

  // Pendiente: el backend aún no tiene servicio para evidencia ni evaluación.
  saveEvaluation(_id: Id, _evaluation: InductionEvaluation): Observable<Induction> {
    const error: ApiError = {
      status: 501,
      message: 'El backend todavía no permite guardar la evidencia ni la evaluación.',
    };
    return throwError(() => error);
  }
}
