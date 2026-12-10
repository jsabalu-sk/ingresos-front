import { asList, isJson, text } from '@core/data/json-utils';
import {
  NewSystemUser,
  SystemUser,
  SystemUserChanges,
  UserDocument,
  UserRole,
} from '../models/system-user.model';

/** Cuerpo de POST /users (CreateUserDto). `schema_name` es obligatorio: vacío el backend responde error. */
export interface CreateUserDto {
  readonly usuario_nombre: string;
  readonly usuario_email: string;
  readonly usuario_password: string;
  readonly schema_name: string;
}

/** Cuerpo de PATCH /users/{id}. El swagger no documenta campos (UpdateUserDto vacío): se envían nombre y correo. */
export interface UpdateUserDto {
  readonly usuario_nombre: string;
  readonly usuario_email: string;
}

/** Cuerpo de POST /users/{id}/documents. */
export interface AddUserDocumentsDto {
  readonly documents: readonly { readonly type: string; readonly number: string }[];
}

export function toAddUserDocumentsDto(documents: readonly UserDocument[]): AddUserDocumentsDto {
  return { documents: documents.map((d) => ({ type: d.tipo, number: d.numero.trim() })) };
}

/** Convierte un usuario de GET /users o GET /users/{id} al modelo del front (nunca lee la contraseña). */
export function toSystemUser(dto: unknown): SystemUser {
  const data = isJson(dto) ? dto : {};
  const email = text(data['usuario_email'] ?? data['email']) ?? '';
  return {
    id: text(data['usuario_id'] ?? data['id']) ?? null,
    nombre: text(data['usuario_nombre'] ?? data['name'] ?? data['nombre']) ?? email,
    email,
    creadoEn: text(data['created_at']) ?? null,
    actualizadoEn: text(data['updated_at']) ?? null,
    documentos: asList(data['documents'])
      .map(toUserDocument)
      .filter((d) => d.numero),
  };
}

/** Documento de `documents` (`{ type, number }`, como en POST /users/{id}/documents). */
function toUserDocument(dto: unknown): UserDocument {
  const data = isJson(dto) ? dto : {};
  return {
    tipo: text(data['type'] ?? data['type_document']) ?? '',
    numero: text(data['number'] ?? data['document_number']) ?? '',
  };
}

/** Cuerpo de POST /users/{id}/roles (AddRolToUserDto). */
export interface AddRoleDto {
  readonly rol_id: string;
}

/** Lista de roles: en la raíz, en `data`/`items` o en `roles`. */
export function toUserRoles(body: unknown): readonly UserRole[] {
  const list = asList(body).length ? asList(body) : asList(isJson(body) ? body['roles'] : null);
  return list.map(toUserRole).filter((role) => role.id);
}

/**
 * Rol de GET /users/roles o GET /users/{id}/roles. El swagger no documenta la respuesta: se acepta el rol plano o
 * anidado en `rol`/`role` (asignación usuario-rol). Ajustar cuando se vea la respuesta real.
 */
export function toUserRole(dto: unknown): UserRole {
  const outer = isJson(dto) ? dto : {};
  const nested = outer['rol'] ?? outer['role'];
  const data = isJson(nested) ? { ...outer, ...nested } : outer;
  const id = text(data['rol_id'] ?? data['role_id'] ?? data['id']) ?? '';
  return {
    id,
    nombre:
      text(
        data['rol_nombre'] ?? data['rol_name'] ?? data['role_name'] ?? data['name'] ?? data['nombre'],
      ) ?? id,
    descripcion:
      text(data['rol_descripcion'] ?? data['rol_description'] ?? data['description']) ?? null,
  };
}

export function toCreateUserDto(user: NewSystemUser, schemaName: string): CreateUserDto {
  return {
    usuario_nombre: user.nombre.trim(),
    usuario_email: user.email.trim().toLowerCase(),
    usuario_password: user.password,
    schema_name: schemaName.trim(),
  };
}

export function toUpdateUserDto(changes: SystemUserChanges): UpdateUserDto {
  return {
    usuario_nombre: changes.nombre.trim(),
    usuario_email: changes.email.trim().toLowerCase(),
  };
}
