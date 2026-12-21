import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import { asList } from '@core/data/json-utils';
import { apiLocationAssignments } from '@core/locations';
import {
  NewSystemUser,
  SystemUser,
  SystemUserChanges,
  UserDocument,
  UserRole,
} from '../models/system-user.model';
import {
  AddRoleDto,
  AddUserDocumentsDto,
  CreateUserDto,
  UpdateUserDto,
  toAddUserDocumentsDto,
  toCreateUserDto,
  toSystemUser,
  toUserRoles,
  toUpdateUserDto,
} from './user-mappers';

const RESOURCE = 'users';

@Injectable({ providedIn: 'root' })
export class UsersRepository {
  private readonly api = inject(ApiService);
  /** Sedes del usuario (`users/{id}/locations`). */
  readonly locations = apiLocationAssignments(this.api, RESOURCE);

  // GET /users ya trae fechas y documentos: no hace falta pedir el detalle de cada usuario.
  list(): Observable<readonly SystemUser[]> {
    return this.api.get<unknown>(RESOURCE).pipe(map((body) => asList(body).map(toSystemUser)));
  }

  /** Registra documentos de identidad del usuario (POST /users/{id}/documents). */
  addDocuments(id: string, documents: readonly UserDocument[]): Observable<void> {
    return this.api
      .post<unknown, AddUserDocumentsDto>(
        `${RESOURCE}/${encodeURIComponent(id)}/documents`,
        toAddUserDocumentsDto(documents),
      )
      .pipe(map(() => undefined));
  }

  /** Catálogo de roles (GET /users/roles). */
  roles(): Observable<readonly UserRole[]> {
    return this.api.get<unknown>(`${RESOURCE}/roles`).pipe(map(toUserRoles));
  }

  /** Roles activos del usuario (GET /users/{id}/roles). */
  rolesOf(id: string): Observable<readonly UserRole[]> {
    return this.api
      .get<unknown>(`${RESOURCE}/${encodeURIComponent(id)}/roles`)
      .pipe(map(toUserRoles));
  }

  /** Asigna un rol al usuario (POST /users/{id}/roles). */
  assignRole(id: string, roleId: string): Observable<void> {
    return this.api
      .post<unknown, AddRoleDto>(`${RESOURCE}/${encodeURIComponent(id)}/roles`, { rol_id: roleId })
      .pipe(map(() => undefined));
  }

  /** `schemaName`: `schema_name` de la empresa elegida en el modal. */
  create(user: NewSystemUser, schemaName: string): Observable<void> {
    return this.api
      .post<unknown, CreateUserDto>(RESOURCE, toCreateUserDto(user, schemaName))
      .pipe(map(() => undefined));
  }

  update(id: string, changes: SystemUserChanges): Observable<void> {
    return this.api
      .patch<unknown, UpdateUserDto>(
        `${RESOURCE}/${encodeURIComponent(id)}`,
        toUpdateUserDto(changes),
      )
      .pipe(map(() => undefined));
  }

  remove(id: string): Observable<void> {
    return this.api
      .delete<unknown>(`${RESOURCE}/${encodeURIComponent(id)}`)
      .pipe(map(() => undefined));
  }
}
