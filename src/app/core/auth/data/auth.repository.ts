import { Observable } from 'rxjs';
import {
  AuthToken,
  GoogleLinkRequest,
  GoogleLoginRequest,
  LoginRequest,
  LoginResult,
  User,
} from '@core/models';

export abstract class AuthRepository {
  /** Valida las credenciales en la empresa y devuelve el token (y el usuario si viene en la respuesta). */
  abstract login(request: LoginRequest): Observable<LoginResult>;
  /** Valida el ID token de Google (cuenta ya vinculada) en la empresa y devuelve token y usuario. */
  abstract loginWithGoogle(request: GoogleLoginRequest): Observable<LoginResult>;
  /** Vincula una cuenta de Google al usuario de la sesión. */
  abstract linkGoogle(request: GoogleLinkRequest): Observable<void>;
  /** Indica si el usuario de la sesión ya tiene una cuenta de Google vinculada. */
  abstract googleStatus(): Observable<boolean>;
  /** Devuelve el usuario de la sesión actual (usa el token que agrega el interceptor). */
  abstract me(): Observable<User>;
  /** Pide tokens nuevos. Sin `refreshToken` (modo cookie) el navegador envía la cookie httpOnly. */
  abstract refresh(refreshToken?: string): Observable<AuthToken>;
  /** Invalida en el backend el token de refresco (modo cookie: el de la cookie). */
  abstract logout(refreshToken?: string): Observable<void>;
}
