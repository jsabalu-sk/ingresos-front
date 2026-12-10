import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandlerFn,
  HttpInterceptorFn,
  HttpRequest,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable, catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '@core/auth/auth.service';
import { SessionKeeperService } from '@core/auth/session-keeper.service';
import { APP_CONFIG } from '@core/config/app-config.token';
import { isTransientError } from '@core/config/session';
import { ApiError } from '@core/models';
import { ToastService } from '@core/services/toast.service';
import { toApiError } from './api-error.mapper';
import { isApiRequest } from './is-api-request';
import { HANDLED_BY_CALLER } from './request-context';

const HANDLED_BY_VIEW = new Set([400, 404, 409, 422]);

/**
 * Normaliza los errores HTTP y avisa al usuario. Ante un 401 con sesión, renueva los tokens y repite la
 * petición una vez; solo cierra la sesión si el backend rechaza la renovación.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const keeper = inject(SessionKeeperService);
  const toast = inject(ToastService);
  const { apiUrl } = inject(APP_CONFIG);

  /** Aviso según el código (salvo que la pantalla lo maneje) y error normalizado para quien llamó. */
  const fail = (error: unknown): Observable<never> => {
    if (!(error instanceof HttpErrorResponse)) return throwError(() => error);
    const apiError = toApiError(error);
    if (req.context.get(HANDLED_BY_CALLER)) return throwError(() => apiError);
    if (error.status === 401 && auth.isAuthenticated()) {
      // 401 tras renovar: el backend no acepta la sesión.
      keeper.expire();
    } else if (error.status === 401) {
      // Credenciales incorrectas: el mensaje lo muestra la pantalla de login.
    } else if (!HANDLED_BY_VIEW.has(error.status)) {
      toast.error(apiError.message);
    }
    return throwError(() => apiError);
  };

  return next(req).pipe(
    catchError((error: unknown) => {
      const renew =
        error instanceof HttpErrorResponse &&
        error.status === 401 &&
        auth.isAuthenticated() &&
        auth.canRefresh() &&
        !isAuthRequest(req, apiUrl);
      return renew ? renewAndRetry(req, next, auth, keeper, error, fail) : fail(error);
    }),
  );
};

/** Renueva (una sola renovación compartida) y repite la petición con el token nuevo. */
function renewAndRetry(
  req: HttpRequest<unknown>,
  next: HttpHandlerFn,
  auth: AuthService,
  keeper: SessionKeeperService,
  original: HttpErrorResponse,
  fail: (error: unknown) => Observable<never>,
): Observable<HttpEvent<unknown>> {
  return auth.refresh().pipe(
    catchError((refreshError: ApiError) => {
      // Rechazo del backend: se cierra la sesión. Falla de red: se conserva y la pantalla recibe el error.
      if (!isTransientError(refreshError.status)) keeper.expire();
      return throwError(() => toApiError(original));
    }),
    switchMap(() =>
      next(req.clone({ setHeaders: { Authorization: `Bearer ${auth.token()}` } })).pipe(
        catchError(fail),
      ),
    ),
  );
}

/** Su 401 no es de sesión vencida (credenciales, refresh o salida): no se renuevan, para no entrar en bucle. */
const NO_RENEW_PATHS = ['auth/login', 'auth/google', 'auth/refresh', 'auth/logout'] as const;

function isAuthRequest(req: HttpRequest<unknown>, apiUrl: string): boolean {
  const base = apiUrl.replace(/\/+$/, '');
  const path = req.url.split('?')[0];
  return isApiRequest(req, apiUrl) && NO_RENEW_PATHS.some((p) => path === `${base}/${p}`);
}
