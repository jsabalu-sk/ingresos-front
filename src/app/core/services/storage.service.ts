import { Injectable } from '@angular/core';
import type { EntryRule } from '@core/entry-types/entry-rule.model';
import type { EntryTypeConfig } from '@core/entry-types/entry-type.model';
import { Company, StoredSession, Tenant } from '@core/models';

export interface StorageSchema {
  session: StoredSession;
  tenants: readonly Tenant[];
  currentTenantId: string;
  selectedCompany: Company;
  /** Tipos de ingreso editados, por id de empresa (sin servicio en el backend). */
  entryTypes: Readonly<Record<string, readonly EntryTypeConfig[]>>;
  /** Reglas por id de empresa y `type_entry` (sin servicio en el backend). */
  entryRules: Readonly<Record<string, Readonly<Record<string, readonly EntryRule[]>>>>;
}

export type StorageKey = keyof StorageSchema;

const PREFIX = 'im.';

@Injectable({ providedIn: 'root' })
export class StorageService {
  /** Lee un valor guardado. */
  get<K extends StorageKey>(key: K): StorageSchema[K] | null {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw ? (JSON.parse(raw) as StorageSchema[K]) : null;
    } catch {
      return null;
    }
  }

  /** Guarda un valor. */
  set<K extends StorageKey>(key: K, value: StorageSchema[K]): void {
    this.safely(() => localStorage.setItem(PREFIX + key, JSON.stringify(value)));
  }

  /** Elimina un valor guardado. */
  remove(key: StorageKey): void {
    this.safely(() => localStorage.removeItem(PREFIX + key));
  }

  private safely(action: () => void): void {
    try {
      action();
    } catch {
      return;
    }
  }
}
