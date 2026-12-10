import { Injectable, inject, signal } from '@angular/core';
import { Observable, defer, shareReplay, tap } from 'rxjs';
import { Company, NewCompany } from '@core/models';
import { StorageService } from '@core/services/storage.service';
import { CompanyRepository } from './data/company.repository';

@Injectable({ providedIn: 'root' })
export class CompanyService {
  private readonly repository = inject(CompanyRepository);
  private readonly storage = inject(StorageService);

  private catalog$ = this.fetchCatalog();
  private readonly _selected = signal<Company | null>(this.storage.get('selectedCompany'));

  readonly selected = this._selected.asReadonly();

  /** Devuelve el catálogo de empresas; se pide al backend una sola vez. */
  list(): Observable<readonly Company[]> {
    return this.catalog$;
  }

  /** Crea una empresa de la plataforma y vuelve a pedir el catálogo. */
  create(company: NewCompany): Observable<void> {
    return this.repository.create(company).pipe(tap(() => (this.catalog$ = this.fetchCatalog())));
  }

  /** Guarda la empresa elegida antes del login. */
  select(company: Company): void {
    this._selected.set(company);
    this.storage.set('selectedCompany', company);
  }

  /** Olvida la empresa elegida. */
  clearSelection(): void {
    this._selected.set(null);
    this.storage.remove('selectedCompany');
  }

  private fetchCatalog(): Observable<readonly Company[]> {
    return defer(() => this.repository.list()).pipe(
      shareReplay({ bufferSize: 1, refCount: false }),
    );
  }
}
