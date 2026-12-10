import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '@core/auth/auth.service';
import { APP_CONFIG } from '@core/config/app-config.token';
import { isApiRequest } from './is-api-request';
import { WITHOUT_TOKEN } from './request-context';

/** Agrega el token de sesión a toda petición dirigida al backend (salvo las marcadas con `withoutToken()`). */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthService).token();
  if (!token || req.context.get(WITHOUT_TOKEN) || !isApiRequest(req, inject(APP_CONFIG).apiUrl))
    return next(req);
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
