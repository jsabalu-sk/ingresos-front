import { TrayProfile, isTrayProfile } from '@core/config/profiles';
import { ROLES, Role } from '@core/config/roles';
import { Json, isJson, text } from '@core/data/json-utils';
import { AuthToken, User } from '@core/models';

const TOKEN_KEYS = ['access_token', 'accessToken', 'token', 'jwt'] as const;

const ROLE_ALIASES: Readonly<Record<string, Role>> = {
  admin: ROLES.ADMIN,
  administrador: ROLES.ADMIN,
  administrator: ROLES.ADMIN,
  // Nombre supuesto: falta confirmarlo con el backend.
  'administrador de ingresos': ROLES.ENTRY_ADMIN,
  admin_ingresos: ROLES.ENTRY_ADMIN,
  operador: ROLES.OPERADOR,
  operator: ROLES.OPERADOR,
  consulta: ROLES.CONSULTA,
  viewer: ROLES.CONSULTA,
};

/** Lugares donde el backend puede dejar el token: raíz, `data` o el objeto `token` ({ accessToken, refreshToken, expiresIn }). */
function tokenSources(body: unknown): readonly Json[] {
  const root = isJson(body) ? body : {};
  return [root['token'], root, root['data']].filter(isJson);
}

/** Busca el token de acceso en la respuesta del login. */
export function extractToken(body: unknown): string | null {
  for (const source of tokenSources(body)) {
    for (const key of TOKEN_KEYS) {
      const token = text(source[key]);
      if (token) return token;
    }
  }
  return null;
}

/** Lee el token de acceso, el de refresco y su duración (segundos) de la respuesta del login. */
export function toAuthToken(body: unknown): AuthToken | null {
  const token = extractToken(body);
  if (!token) return null;
  const source = tokenSources(body).find((s) => TOKEN_KEYS.some((k) => text(s[k]) === token)) ?? {};
  const expiresIn = Number(source['expiresIn'] ?? source['expires_in']);
  return {
    token,
    refreshToken: text(source['refreshToken'] ?? source['refresh_token']),
    expiresIn: Number.isFinite(expiresIn) && expiresIn > 0 ? expiresIn : undefined,
  };
}

/** Nombre de un rol del backend: texto u objeto (`rol_nombre` en /auth/me). */
function roleName(value: unknown): string | undefined {
  return (
    text(value) ??
    (isJson(value) ? text(value['rol_nombre'] ?? value['name'] ?? value['role_name']) : undefined)
  );
}

/** Convierte un nombre de rol del backend a un rol conocido del front. */
function toRole(name: string): Role | null {
  return ROLE_ALIASES[name.toLowerCase()] ?? null;
}

/** Código de un elemento de `profiles` (ej. `"user_salud"`); null si no es de `TRAY_PROFILE`. */
function toTrayProfile(value: unknown): TrayProfile | null {
  const code = text(value)?.trim().toLowerCase();
  return isTrayProfile(code) ? code : null;
}

/**
 * Bandejas que el usuario puede ver: `profiles: ["user_salud", …]` de login y /auth/me. Solo se aceptan códigos
 * de `TRAY_PROFILE`, sin repetidos.
 */
function toTrayProfiles(data: Json): readonly TrayProfile[] {
  const profiles = data['profiles'];
  const found = Array.isArray(profiles) ? profiles.map(toTrayProfile) : [];
  return [...new Set(found.filter((p): p is TrayProfile => p !== null))];
}

/** Convierte la respuesta de login o de GET /auth/me al modelo User del front. */
export function toUser(body: unknown, fallbackEmail: string): User {
  const root = isJson(body) ? body : {};
  const data = [root['user'], root['data']].find(isJson) ?? root;
  const email = text(data['usuario_email'] ?? data['email']) ?? fallbackEmail;
  const fullName = [data['first_name'], data['paternal_last_name'] ?? data['last_name']]
    .map(text)
    .filter(Boolean)
    .join(' ');
  const rawRoles = Array.isArray(data['roles'])
    ? data['roles']
    : [data['role'] ?? data['usuario_rol'] ?? data['rol']];
  const names = rawRoles.map(roleName).filter((n): n is string => !!n);
  return {
    id: text(data['usuario_id'] ?? data['id'] ?? data['user_id'] ?? data['sub']) ?? email,
    nombre:
      text(data['usuario_nombre'] ?? data['name'] ?? data['nombre'] ?? data['full_name']) ??
      (fullName || email),
    email,
    roles: names.map(toRole).filter((r): r is Role => r !== null),
    roleNames: [...new Set(names)],
    trayProfiles: toTrayProfiles(data),
  };
}
