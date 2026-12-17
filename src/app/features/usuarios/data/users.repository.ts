import { Observable } from 'rxjs';
import { LocationAssignmentSource } from '@core/locations';
import {
  NewSystemUser,
  SystemUser,
  SystemUserChanges,
  UserDocument,
  UserRole,
} from '../models/system-user.model';

export abstract class UsersRepository {
  abstract list(): Observable<readonly SystemUser[]>;
  /** `schemaName`: `schema_name` de la empresa elegida en el modal. */
  abstract create(user: NewSystemUser, schemaName: string): Observable<void>;
  abstract update(id: string, changes: SystemUserChanges): Observable<void>;
  abstract remove(id: string): Observable<void>;
  /** Registra documentos de identidad del usuario (POST /users/{id}/documents). */
  abstract addDocuments(id: string, documents: readonly UserDocument[]): Observable<void>;
  /** Catálogo de roles (GET /users/roles). */
  abstract roles(): Observable<readonly UserRole[]>;
  /** Roles activos del usuario (GET /users/{id}/roles). */
  abstract rolesOf(id: string): Observable<readonly UserRole[]>;
  /** Asigna un rol al usuario (POST /users/{id}/roles). */
  abstract assignRole(id: string, roleId: string): Observable<void>;
  /** Sedes del usuario (`users/{id}/locations`). */
  abstract readonly locations: LocationAssignmentSource;
}
