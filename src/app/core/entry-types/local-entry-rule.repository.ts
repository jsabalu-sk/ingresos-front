import { Injectable, inject } from '@angular/core';
import { Observable, defer, of } from 'rxjs';
import { StorageService } from '@core/services/storage.service';
import { TenantService } from '@core/tenant/tenant.service';
import { EntryRule } from './entry-rule.model';
import { EntryRuleRepository } from './entry-rule.repository';

/** Sin servicio en el backend (pendiente 60): reglas en este navegador, por empresa y tipo de ingreso. */
@Injectable()
export class LocalEntryRuleRepository implements EntryRuleRepository {
  private readonly storage = inject(StorageService);
  private readonly tenants = inject(TenantService);

  list(entryType: string): Observable<readonly EntryRule[]> {
    return defer(() => of(this.read(entryType)));
  }

  save(entryType: string, rule: EntryRule): Observable<void> {
    return defer(() => {
      const rules = this.read(entryType);
      const exists = rules.some((r) => r.id === rule.id);
      return this.write(
        entryType,
        exists ? rules.map((r) => (r.id === rule.id ? rule : r)) : [...rules, rule],
      );
    });
  }

  remove(entryType: string, id: string): Observable<void> {
    return defer(() =>
      this.write(
        entryType,
        this.read(entryType).filter((r) => r.id !== id),
      ),
    );
  }

  private read(entryType: string): readonly EntryRule[] {
    const tenantId = this.tenants.currentId();
    const all = this.storage.get('entryRules');
    return (tenantId && all?.[tenantId]?.[entryType]) || [];
  }

  private write(entryType: string, rules: readonly EntryRule[]): Observable<void> {
    const tenantId = this.tenants.currentId();
    if (tenantId) {
      const all = this.storage.get('entryRules');
      this.storage.set('entryRules', {
        ...all,
        [tenantId]: { ...all?.[tenantId], [entryType]: rules },
      });
    }
    return of(undefined);
  }
}
