import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { EntryTypeRepository } from '@core/entry-types/entry-type.repository';
import { EntryRequirement } from '../models/entry-request.model';
import { EntryRequirementRepository } from './entry-requirement.repository';

/** Requisitos tomados de la configuración del tipo de ingreso (Configuración → Solicitudes ingreso). */
@Injectable()
export class ConfiguredEntryRequirementRepository implements EntryRequirementRepository {
  private readonly entryTypes = inject(EntryTypeRepository);

  list(entryType: string): Observable<readonly EntryRequirement[]> {
    return this.entryTypes
      .list()
      .pipe(map((types) => types.find((t) => t.value === entryType)?.requirements ?? []));
  }
}
