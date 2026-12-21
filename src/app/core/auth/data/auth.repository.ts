import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import { handledByCaller, withoutToken } from '@core/api/request-context';
import { isJson, text } from '@core/data/json-utils';
import {
  ApiError,
  AuthToken,
  GoogleLinkRequest,
  GoogleLoginRequest,
  LoginRequest,
  LoginResult,
  User,
} from '@core/models';
import { toAuthToken, toUser } from './auth-mappers';

/** Cuerpo que espera POST /auth/login (LoginUserDto del backend). */
interface LoginUserDto {
  readonly email: string;
  readonly password: string;
  readonly company_id: number;
}

/** Convierte las credenciales del front al formato del backend. */
function toLoginUserDto(request: LoginRequest): LoginUserDto {
  return {
    email: request.email.trim(),
    password: request.password,
    company_id: Number(request.empresaId),
  };
}

const GOOGLE_LINKED_KEYS = [
  'linked',
  'isLinked',
  'is_linked',
  'googleLinked',
  'google_linked',
  'status',
] as const;

/** Lee si hay Google vinculado de la respuesta de /auth/google/status. */
function toGoogleLinked(body: unknown): boolean {
  if (typeof body === 'boolean') return body;
  if (!isJson(body)) return false;
  const source = isJson(body['data']) ? body['data'] : body;
  return GOOGLE_LINKED_KEYS.some((key) => source[key] === true);
}

@Injectable({ providedIn: 'root' })
export class AuthRepository {
  private readonly api = inject(ApiService);

  /** Valida las credenciales en la empresa y devuelve el token (y el usuario si viene en la respuesta). */
  // Respuesta: { usuario_id, usuario_nombre, usuario_email, token: { accessToken, refreshToken, expiresIn } }
  login(request: LoginRequest): Observable<LoginResult> {
    const email = request.email.trim();
    return this.api
      .post<unknown, LoginUserDto>('auth/login', toLoginUserDto(request))
      .pipe(map((body) => this.toLoginResult(body, email)));
  }

  /** Valida el ID token de Google (cuenta ya vinculada) en la empresa y devuelve token y usuario. */
  // Misma respuesta que /auth/login. Solo funciona si la cuenta de Google ya está vinculada al usuario.
  // Los errores (p. ej. 403 sin acceso a la empresa) los muestra la pantalla de login, sin aviso global.
  // GoogleLoginDto { credential } (contrato /api-json); sin company_id.
  loginWithGoogle(request: GoogleLoginRequest): Observable<LoginResult> {
    return this.api
      .post<unknown, GoogleLoginRequest>('auth/google', request, handledByCaller())
      .pipe(map((body) => this.toLoginResult(body, '')));
  }

  /** Vincula una cuenta de Google al usuario de la sesión. */
  // LinkGoogleDto { credential } + Bearer del interceptor → 204 (contrato /api-json, 2026-12-03).
  // Los errores los muestra el modal (handledByCaller), no el aviso global.
  linkGoogle(request: GoogleLinkRequest): Observable<void> {
    return this.api
      .post<unknown, GoogleLinkRequest>('auth/google/link', request, handledByCaller())
      .pipe(map(() => undefined));
  }

  /** Indica si el usuario de la sesión ya tiene una cuenta de Google vinculada. */
  // GET /auth/google/status + Bearer → 200. El contrato no define la respuesta: se acepta un booleano
  // o un objeto con la marca (linked, isLinked, googleLinked…). Sin dato reconocible → false.
  googleStatus(): Observable<boolean> {
    return this.api
      .get<unknown>('auth/google/status', undefined, handledByCaller())
      .pipe(map((body) => toGoogleLinked(body)));
  }

  /** Devuelve el usuario de la sesión actual (usa el token que agrega el interceptor). */
  me(): Observable<User> {
    // Sin respaldo: AuthService completa con los datos del login lo que no venga.
    return this.api.get<unknown>('auth/me').pipe(map((body) => toUser(body, '')));
  }

  /** Pide tokens nuevos. Sin `refreshToken` (modo cookie) el navegador envía la cookie httpOnly. */
  // JSON: RefreshTokenDto { refreshToken } + Bearer → 200 { accessToken, refreshToken, expiresIn } (2026-12-02).
  // Cookie (sin refreshToken): sin cuerpo ni Bearer; el navegador envía la cookie httpOnly.
  // El error lo maneja la renovación de sesión (SessionKeeperService / interceptor).
  refresh(refreshToken?: string): Observable<AuthToken> {
    const request = refreshToken
      ? this.api.post<unknown>('auth/refresh', { refreshToken }, handledByCaller())
      : this.api.post<unknown>('auth/refresh', {}, handledByCaller(withoutToken()));
    return request.pipe(
      map((body) => {
        const auth = toAuthToken(body);
        if (!auth) throw this.noTokenError();
        return auth;
      }),
    );
  }

  /** Invalida en el backend el token de refresco (modo cookie: el de la cookie). */
  // RefreshTokenDto { refreshToken } + Bearer → 204 (modo cookie: sin cuerpo, el backend borra la cookie).
  // Al salir no se muestran errores: la sesión local se borra igual.
  logout(refreshToken?: string): Observable<void> {
    return this.api.post<void>('auth/logout', refreshToken ? { refreshToken } : {}, handledByCaller());
  }

  /** Token y, si vienen, datos del usuario de una respuesta de login. */
  // El backend puede responder 200 con { error, message } (p. ej. /auth/google sin acceso): se trata como 403.
  private toLoginResult(body: unknown, fallbackEmail: string): LoginResult {
    const auth = toAuthToken(body);
    const rejected = isJson(body) ? text(body['message'] ?? body['error']) : undefined;
    if (!auth && rejected) throw { status: 403, message: rejected } satisfies ApiError;
    if (!auth) throw this.noTokenError();
    const hasUser = isJson(body) && ('usuario_id' in body || 'usuario_email' in body);
    return { ...auth, usuario: hasUser ? toUser(body, fallbackEmail) : undefined };
  }

  private noTokenError(): ApiError {
    return { status: 500, message: 'El servidor no devolvió el token de acceso.' };
  }
}
