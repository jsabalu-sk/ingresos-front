import { Observable } from 'rxjs';
import { Location, Organization, Responsible } from '../models/entry-request.model';

/** Listas que usa el formulario de solicitud: sociedades, sedes y responsables de la empresa activa. */
export abstract class EntryCatalogRepository {
  abstract organizations(): Observable<readonly Organization[]>;
  abstract locations(): Observable<readonly Location[]>;
  abstract responsibles(): Observable<readonly Responsible[]>;
}
