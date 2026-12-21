import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import { asList } from '@core/data/json-utils';
import {
  CreateLocationDto,
  toCreateLocationDto,
  toCreateOrganizationDto,
  toLocation,
  toOrganization,
} from './location-mappers';
import { Location, NewLocation, NewOrganization, Organization } from './location.model';

/** Sociedades y sedes de la empresa activa. */
@Injectable({ providedIn: 'root' })
export class LocationRepository {
  private readonly api = inject(ApiService);

  organizations(): Observable<readonly Organization[]> {
    return this.api
      .get<unknown>('locations/organization')
      .pipe(map((body) => asList(body).map(toOrganization)));
  }

  /** Todas las sedes con su `organizationId`; el filtro por sociedad se hace en el front. */
  locations(): Observable<readonly Location[]> {
    return this.api
      .get<unknown>('locations/location')
      .pipe(map((body) => asList(body).map(toLocation)));
  }

  createOrganization(organization: NewOrganization): Observable<void> {
    return this.api
      .post<unknown, CreateLocationDto>('locations', toCreateOrganizationDto(organization))
      .pipe(map(() => undefined));
  }

  createLocation(location: NewLocation): Observable<void> {
    return this.api
      .post<unknown, CreateLocationDto>('locations', toCreateLocationDto(location))
      .pipe(map(() => undefined));
  }
}
