import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import { asList, isJson } from '@core/data/json-utils';
import { Person, SearchCustomerDto, toPerson } from '@core/people';
import {
  GateEmployeeResult,
  GateEntry,
  GateMark,
  GateMarkType,
  GateSearchQuery,
  GateSearchResult,
} from '../models/gate.model';
import {
  toEmployeeMarkList,
  toEmployeeMarkType,
  toGateEmployeeResult,
} from './gate-employee-mappers';
import {
  RegisterMarkDto,
  toGateMarkList,
  toGateSearchResult,
  toRegisterMarkDto,
  toGateSearchDto,
} from './gate-mappers';

@Injectable({ providedIn: 'root' })
export class GateRepository {
  private readonly api = inject(ApiService);

  /** Busca a la persona por documento y sus solicitudes vigentes; 404 si no existe. */
  search(query: GateSearchQuery): Observable<GateSearchResult> {
    return this.api
      .post<unknown, SearchCustomerDto>('entry-mark/search', toGateSearchDto(query))
      .pipe(map((body) => toGateSearchResult(body, query)));
  }

  /** Registra la marca de ingreso de la persona con esa solicitud. */
  register(entry: GateEntry): Observable<void> {
    return this.api
      .post<unknown, RegisterMarkDto>('entry-mark/register', toRegisterMarkDto(entry))
      .pipe(map(() => undefined));
  }

  /** Personas con ingreso programado. */
  planned(): Observable<readonly Person[]> {
    return this.api
      .get<unknown>('entry-mark/planned')
      .pipe(map((body) => asList(body).filter(isJson).map(toPerson)));
  }

  /** Marcas de ingreso registradas. */
  marks(): Observable<readonly GateMark[]> {
    return this.api
      .get<unknown>('entry-mark/marks')
      .pipe(map((body) => toGateMarkList(asList(body).filter(isJson))));
  }

  /** Busca al trabajador por documento y si está autorizado; 404 si no existe. */
  // employee-marks recibe EmployeeDocumentDto: el mismo { type_document, document_number } de la búsqueda.
  searchEmployee(query: GateSearchQuery): Observable<GateEmployeeResult> {
    return this.api
      .post<unknown, SearchCustomerDto>('employee-marks/search', toGateSearchDto(query))
      .pipe(map((body) => toGateEmployeeResult(body, query)));
  }

  /** El backend valida y registra la marca; devuelve el tipo (ingreso o salida) si lo informa. */
  registerEmployee(query: GateSearchQuery): Observable<GateMarkType | null> {
    return this.api
      .post<unknown, SearchCustomerDto>('employee-marks/register', toGateSearchDto(query))
      .pipe(map(toEmployeeMarkType));
  }

  /** Marcas de trabajadores de hoy. */
  employeeMarks(): Observable<readonly GateMark[]> {
    return this.api
      .get<unknown>('employee-marks')
      .pipe(map((body) => toEmployeeMarkList(asList(body).filter(isJson))));
  }
}
