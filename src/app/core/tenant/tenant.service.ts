import { Injectable, computed, inject, signal } from '@angular/core';
import { APP_CONFIG } from '@core/config/app-config.token';
import { FeatureKey } from '@core/config/features';
import { Id, Tenant } from '@core/models';
import { StorageService } from '@core/services/storage.service';

@Injectable({ providedIn: 'root' })
export class TenantService {
  private readonly storage = inject(StorageService);
  private readonly config = inject(APP_CONFIG);

  private readonly _available = signal<readonly Tenant[]>(this.storage.get('tenants') ?? []);
  private readonly _currentId = signal<Id | null>(this.storage.get('currentTenantId'));

  readonly available = this._available.asReadonly();
  readonly current = computed<Tenant | null>(
    () => this._available().find((t) => t.id === this._currentId()) ?? null,
  );
  readonly currentId = computed<Id | null>(() => this.current()?.id ?? null);
  readonly hasTenant = computed(() => this.current() !== null);
  readonly hasMultiple = computed(() => this._available().length > 1);

  readonly locale = computed(() => this.current()?.settings.locale ?? this.config.defaultLocale);
  readonly currency = computed(
    () => this.current()?.settings.currency ?? this.config.defaultCurrency,
  );

  /** Indica si la empresa activa tiene el módulo habilitado. */
  hasFeature(feature: FeatureKey): boolean {
    return this.current()?.settings.features.includes(feature) ?? false;
  }

  /** Registra las empresas del usuario y selecciona la única si solo hay una. */
  setAvailable(tenants: readonly Tenant[]): void {
    this._available.set(tenants);
    this.storage.set('tenants', tenants);

    if (tenants.length === 1) {
      this.select(tenants[0].id);
    } else if (!this.current()) {
      this.clearCurrent();
    }
  }

  /** Cambia la empresa activa. */
  select(id: Id): void {
    if (!this._available().some((t) => t.id === id)) return;
    this._currentId.set(id);
    this.storage.set('currentTenantId', id);
  }

  /** Elimina las empresas y la selección. */
  clear(): void {
    this._available.set([]);
    this.storage.remove('tenants');
    this.clearCurrent();
  }

  private clearCurrent(): void {
    this._currentId.set(null);
    this.storage.remove('currentTenantId');
  }
}
