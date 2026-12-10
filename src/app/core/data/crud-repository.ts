import { Observable } from 'rxjs';
import { Entity, Id, PageQuery, PagedResult } from '@core/models';

export abstract class CrudRepository<
  T extends Entity,
  TCreate = Omit<T, 'id'>,
  TUpdate = Partial<TCreate>,
> {
  abstract list(query: PageQuery): Observable<PagedResult<T>>;
  abstract getById(id: Id): Observable<T>;
  abstract create(data: TCreate): Observable<T>;
  abstract update(id: Id, data: TUpdate): Observable<T>;
  abstract delete(id: Id): Observable<void>;
}
