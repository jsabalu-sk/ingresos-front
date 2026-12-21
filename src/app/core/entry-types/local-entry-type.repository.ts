import { Injectable, inject } from '@angular/core';
import { Observable, defer, of } from 'rxjs';
import { StorageService } from '@core/services/storage.service';
import { TenantService } from '@core/tenant/tenant.service';
import { DEFAULT_ENTRY_TYPES } from './default-entry-types';
import { EntryTypeConfig } from './entry-type.model';
import { mergeEntryTypes } from './entry-type-rules';

/**
 * Lo que el backend no guarda del tipo de ingreso, en este navegador y por empresa: nombre, descripción, secciones,
 * quién completa, y nombre y plantilla de cada documento. Lo usa `EntryTypeRepository`.
 */
@Injectable({ providedIn: 'root' })
export class LocalEntryTypeRepository {
  private readonly storage = inject(StorageService);
  private readonly tenants = inject(TenantService);

  list(): Observable<readonly EntryTypeConfig[]> {
    return defer(() => of(mergeEntryTypes(DEFAULT_ENTRY_TYPES, this.saved())));
  }

  save(type: EntryTypeConfig): Observable<void> {
    return defer(() => {
      this.write([...this.saved().filter((t) => t.value !== type.value), type]);
      return of(undefined);
    });
  }

  reset(value: string): Observable<void> {
    return defer(() => {
      this.write(this.saved().filter((t) => t.value !== value));
      return of(undefined);
    });
  }

  private saved(): readonly EntryTypeConfig[] {
    const tenantId = this.tenants.currentId();
    const all = this.storage.get('entryTypes');
    return (tenantId && all?.[tenantId]) || [];
  }

  private write(types: readonly EntryTypeConfig[]): void {
    const tenantId = this.tenants.currentId();
    if (!tenantId) return;
    this.storage.set('entryTypes', { ...this.storage.get('entryTypes'), [tenantId]: types });
  }
}
