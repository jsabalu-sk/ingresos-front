import { inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import { findList } from '@core/data/json-utils';
import { apiLocationAssignments } from '@core/locations';
import { Id, PagedResult } from '@core/models';
import { Person } from '@core/people';
import {
  ActiveEmployeeBlock,
  BulkEmployeesResult,
  Employee,
  EmployeeBlock,
  NewEmployeeBlock,
} from '../models/employee.model';
import {
  CreateEmployeeBlockDto,
  CreateEmployeeDto,
  toActiveEmployeeBlock,
  toBulkEmployeesResult,
  toCreateEmployeeBlockDto,
  toCreateEmployeeDto,
  toEmployeeBlock,
  toEmployeePage,
} from './employee-mappers';
import { EmployeesRepository } from './employees.repository';

const RESOURCE = 'employees';
const BLOCKS = 'employee-blocks';

export class ApiEmployeesRepository implements EmployeesRepository {
  private readonly api = inject(ApiService);
  readonly locations = apiLocationAssignments(this.api, RESOURCE);

  list(page: number, limit: number): Observable<PagedResult<Employee>> {
    return this.api
      .get<unknown>(RESOURCE, { page, limit })
      .pipe(map((body) => toEmployeePage(body, { page, limit })));
  }

  create(persona: Person): Observable<void> {
    return this.api
      .post<unknown, CreateEmployeeDto>(RESOURCE, toCreateEmployeeDto(persona))
      .pipe(map(() => undefined));
  }

  createMany(personas: readonly Person[]): Observable<BulkEmployeesResult> {
    return this.api
      .post<unknown, { employees: readonly CreateEmployeeDto[] }>(`${RESOURCE}/bulk`, {
        employees: personas.map(toCreateEmployeeDto),
      })
      .pipe(map((body) => toBulkEmployeesResult(body, personas.length)));
  }

  activeBlocks(): Observable<readonly ActiveEmployeeBlock[]> {
    return this.api
      .get<unknown>(BLOCKS)
      .pipe(map((body) => (findList(body) ?? []).map(toActiveEmployeeBlock)));
  }

  blocks(employeeId: Id): Observable<readonly EmployeeBlock[]> {
    return this.api
      .get<unknown>(`${this.path(employeeId)}/blocks`)
      .pipe(map((body) => (findList(body) ?? []).map(toEmployeeBlock)));
  }

  block(employeeId: Id, block: NewEmployeeBlock): Observable<void> {
    return this.api
      .post<unknown, CreateEmployeeBlockDto>(BLOCKS, toCreateEmployeeBlockDto(employeeId, block))
      .pipe(map(() => undefined));
  }

  resolveBlock(blockId: Id): Observable<void> {
    return this.api
      .patch<unknown>(`${BLOCKS}/${encodeURIComponent(blockId)}/resolve`, {})
      .pipe(map(() => undefined));
  }

  private path(employeeId: Id): string {
    return `${RESOURCE}/${encodeURIComponent(employeeId)}`;
  }
}
