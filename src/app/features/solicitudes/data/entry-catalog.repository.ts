import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import { asList } from '@core/data/json-utils';
import { Location, Organization, Responsible } from '../models';
import { toLocation, toOrganization } from '@core/locations';
import { toResponsible } from './entry-mappers';

/** Listas que usa el formulario de solicitud: sociedades, sedes y responsables de la empresa activa. */
@Injectable({ providedIn: 'root' })
export class EntryCatalogRepository {
  private readonly api = inject(ApiService);

  organizations(): Observable<readonly Organization[]> {
    return this.api
      .get<unknown>('locations/organization')
      .pipe(map((body) => asList(body).map(toOrganization)));
  }

  //devuelve todas las sedes con su organization_id; el filtro por sociedad se hace en el front.
  locations(): Observable<readonly Location[]> {
    return this.api
      .get<unknown>('locations/location')
      .pipe(map((body) => asList(body).map(toLocation)));
  }

  responsibles(): Observable<readonly Responsible[]> {
    return this.api
      .get<unknown>('entry-create/users-responsibles')
      .pipe(map((body) => asList(body).map(toResponsible)));
  }
}
