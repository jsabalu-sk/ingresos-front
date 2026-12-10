import { inject } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import { asList } from '@core/data/json-utils';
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
import { UsersRepository } from './users.repository';

const RESOURCE = 'users';

export class ApiUsersRepository implements UsersRepository {
  private readonly api = inject(ApiService);

  // GET /users solo trae id, nombre y correo: las fechas y documentos se completan con GET /users/{id}.
  list(): Observable<readonly SystemUser[]> {
    return this.api.get<unknown>(RESOURCE).pipe(
      map((body) => asList(body).map(toSystemUser)),
      switchMap((users) =>
        users.length ? forkJoin(users.map((u) => this.withDetail(u))) : of([]),
      ),
    );
  }

  addDocuments(id: string, documents: readonly UserDocument[]): Observable<void> {
    return this.api
      .post<unknown, AddUserDocumentsDto>(
        `${RESOURCE}/${encodeURIComponent(id)}/documents`,
        toAddUserDocumentsDto(documents),
      )
      .pipe(map(() => undefined));
  }

  roles(): Observable<readonly UserRole[]> {
    return this.api.get<unknown>(`${RESOURCE}/roles`).pipe(map(toUserRoles));
  }

  rolesOf(id: string): Observable<readonly UserRole[]> {
    return this.api
      .get<unknown>(`${RESOURCE}/${encodeURIComponent(id)}/roles`)
      .pipe(map(toUserRoles));
  }

  assignRole(id: string, roleId: string): Observable<void> {
    return this.api
      .post<unknown, AddRoleDto>(`${RESOURCE}/${encodeURIComponent(id)}/roles`, { rol_id: roleId })
      .pipe(map(() => undefined));
  }

  /** Completa el usuario con su detalle; si falla, se queda con lo de la lista. */
  private withDetail(user: SystemUser): Observable<SystemUser> {
    if (!user.id) return of(user);
    return this.api.get<unknown>(`${RESOURCE}/${encodeURIComponent(user.id)}`).pipe(
      map((body) => ({ ...user, ...pickDetail(toSystemUser(body)) })),
      catchError(() => of(user)),
    );
  }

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

/** Lo que solo trae el detalle. */
function pickDetail({ creadoEn, actualizadoEn, documentos }: SystemUser): Partial<SystemUser> {
  return { creadoEn, actualizadoEn, documentos };
}
