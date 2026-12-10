import { inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import { Entity, Id, PageQuery, PagedResult } from '@core/models';
import { CrudRepository } from './crud-repository';

export abstract class ApiCrudRepository<
  T extends Entity,
  TCreate = Omit<T, 'id'>,
  TUpdate = Partial<TCreate>,
> extends CrudRepository<T, TCreate, TUpdate> {
  protected readonly api = inject(ApiService);
  protected abstract readonly resource: string;

  list(query: PageQuery): Observable<PagedResult<T>> {
    return this.api.get<PagedResult<T>>(this.resource, { ...query });
  }

  getById(id: Id): Observable<T> {
    return this.api.get<T>(`${this.resource}/${id}`);
  }

  create(data: TCreate): Observable<T> {
    return this.api.post<T>(this.resource, data);
  }

  update(id: Id, data: TUpdate): Observable<T> {
    return this.api.put<T>(`${this.resource}/${id}`, data);
  }

  delete(id: Id): Observable<void> {
    return this.api.delete<void>(`${this.resource}/${id}`);
  }
}
