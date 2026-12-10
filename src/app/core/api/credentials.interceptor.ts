import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { APP_CONFIG } from '@core/config/app-config.token';
import { isApiRequest } from './is-api-request';

/** Con refresh en cookie httpOnly, las peticiones al backend envían y guardan cookies (`withCredentials`). */
export const credentialsInterceptor: HttpInterceptorFn = (req, next) => {
  const { apiUrl, refreshInCookie } = inject(APP_CONFIG);
  if (!refreshInCookie || !isApiRequest(req, apiUrl)) return next(req);
  return next(req.clone({ withCredentials: true }));
};
