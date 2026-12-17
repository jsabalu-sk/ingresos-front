import { Id } from './common.model';
import { User } from './user.model';

export interface LoginCredentials {
  readonly email: string;
  readonly password: string;
}

export interface LoginRequest extends LoginCredentials {
  readonly empresaId: Id;
}

/** Login con Google (GoogleLoginDto): solo el ID token que devuelve Google Identity Services. */
export interface GoogleLoginRequest {
  readonly credential: string;
}

/** Vincular Google al usuario de la sesión (LinkGoogleDto): solo el ID token de Google. */
export interface GoogleLinkRequest {
  readonly credential: string;
}

export interface AuthToken {
  readonly token: string;
  readonly refreshToken?: string;
  /** Duración del token de acceso en segundos. */
  readonly expiresIn?: number;
}

/** Respuesta del login ya convertida: token y, si el backend lo envía, el usuario. */
export interface LoginResult extends AuthToken {
  readonly usuario?: User;
}

/** Pedido del correo de recuperación: el backend busca la cuenta solo por correo (RecoverPasswordDto). */
export interface PasswordResetRequest {
  readonly email: string;
}

/** Nueva contraseña con el token que llegó en el correo. */
export interface NewPasswordRequest {
  readonly token: string;
  readonly password: string;
}

export interface Session {
  readonly token: string;
  readonly usuario: User;
  readonly refreshToken?: string;
  /** Momento en que vence el token de acceso (milisegundos desde 1970). */
  readonly expiresAt?: number;
}

/**
 * Lo que se guarda en localStorage. Refresh en JSON: la sesión completa (el refresh pide el Bearer).
 * Refresh en cookie: solo el usuario; el token vive en memoria y se recupera con /auth/refresh al abrir la app.
 */
export interface StoredSession {
  readonly usuario: User;
  readonly token?: string;
  readonly refreshToken?: string;
  readonly expiresAt?: number;
}
