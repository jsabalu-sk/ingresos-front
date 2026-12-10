import { inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import { asList, isJson } from '@core/data/json-utils';
import { Person, SearchCustomerDto, toPerson } from '@core/people';
import { GateEntry, GateMark, GateSearchQuery, GateSearchResult } from '../models/gate.model';
import {
  RegisterMarkDto,
  toGateMarkList,
  toGateSearchResult,
  toRegisterMarkDto,
  toGateSearchDto,
} from './gate-mappers';
import { GateRepository } from './gate.repository';

export class ApiGateRepository implements GateRepository {
  private readonly api = inject(ApiService);

  search(query: GateSearchQuery): Observable<GateSearchResult> {
    return this.api
      .post<unknown, SearchCustomerDto>('entry-mark/search', toGateSearchDto(query))
      .pipe(map((body) => toGateSearchResult(body, query)));
  }

  register(entry: GateEntry): Observable<void> {
    return this.api
      .post<unknown, RegisterMarkDto>('entry-mark/register', toRegisterMarkDto(entry))
      .pipe(map(() => undefined));
  }

  planned(): Observable<readonly Person[]> {
    return this.api
      .get<unknown>('entry-mark/planned')
      .pipe(map((body) => asList(body).filter(isJson).map(toPerson)));
  }

  marks(): Observable<readonly GateMark[]> {
    return this.api
      .get<unknown>('entry-mark/marks')
      .pipe(map((body) => toGateMarkList(asList(body).filter(isJson))));
  }
}
