import { Observable } from 'rxjs';
import { Location, NewLocation, NewOrganization, Organization } from './location.model';

/** Sociedades y sedes de la empresa activa. */
export abstract class LocationRepository {
  abstract organizations(): Observable<readonly Organization[]>;
  /** Todas las sedes con su `organizationId`; el filtro por sociedad se hace en el front. */
  abstract locations(): Observable<readonly Location[]>;
  abstract createOrganization(organization: NewOrganization): Observable<void>;
  abstract createLocation(location: NewLocation): Observable<void>;
}
