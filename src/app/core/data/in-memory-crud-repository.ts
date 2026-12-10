import { inject } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { Entity, Id, PageQuery, PagedResult } from '@core/models';
import { TenantService } from '@core/tenant/tenant.service';
import { CrudRepository } from './crud-repository';

const LATENCY_MS = 400;

export abstract class InMemoryCrudRepository<
  T extends Entity,
  TCreate = Omit<T, 'id'>,
  TUpdate = Partial<TCreate>,
> extends CrudRepository<T, TCreate, TUpdate> {
  private readonly tenants = inject(TenantService);
  private readonly store = new Map<Id, T[]>();

  protected abstract seed(tenantId: Id): T[];

  list(query: PageQuery): Observable<PagedResult<T>> {
    const search = query.search?.trim().toLowerCase();
    const filtered = search
      ? this.rows().filter((row) =>
          Object.values(row).some((v) => typeof v === 'string' && v.toLowerCase().includes(search)),
        )
      : this.rows();
    const start = (query.page - 1) * query.pageSize;
    return this.respond({
      items: filtered.slice(start, start + query.pageSize),
      total: filtered.length,
      page: query.page,
      pageSize: query.pageSize,
    });
  }

  getById(id: Id): Observable<T> {
    const found = this.rows().find((r) => r.id === id);
    return found ? this.respond(found) : this.notFound();
  }

  create(data: TCreate): Observable<T> {
    const created = { ...data, id: crypto.randomUUID() } as unknown as T;
    this.setRows([...this.rows(), created]);
    return this.respond(created);
  }

  update(id: Id, data: TUpdate): Observable<T> {
    const current = this.rows().find((r) => r.id === id);
    if (!current) return this.notFound();
    const updated: T = { ...current, ...data, id };
    this.setRows(this.rows().map((r) => (r.id === id ? updated : r)));
    return this.respond(updated);
  }

  delete(id: Id): Observable<void> {
    this.setRows(this.rows().filter((r) => r.id !== id));
    return this.respond(undefined);
  }

  private tenantId(): Id {
    return this.tenants.currentId() ?? 'sin-empresa';
  }

  private rows(): T[] {
    const id = this.tenantId();
    if (!this.store.has(id)) this.store.set(id, this.seed(id));
    return this.store.get(id)!;
  }

  private setRows(rows: T[]): void {
    this.store.set(this.tenantId(), rows);
  }

  private respond<R>(value: R): Observable<R> {
    return of(value).pipe(delay(LATENCY_MS));
  }

  private notFound(): Observable<never> {
    return throwError(() => new HttpErrorResponse({ status: 404, statusText: 'Not Found' }));
  }
}
