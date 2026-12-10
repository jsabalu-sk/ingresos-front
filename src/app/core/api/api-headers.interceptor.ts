import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { APP_CONFIG } from '@core/config/app-config.token';
import { isApiRequest } from './is-api-request';

/** Agrega los headers fijos del entorno a toda petición dirigida al backend. */
export const apiHeadersInterceptor: HttpInterceptorFn = (req, next) => {
  const { apiUrl, apiHeaders } = inject(APP_CONFIG);
  if (!apiHeaders || !isApiRequest(req, apiUrl)) return next(req);
  return next(req.clone({ setHeaders: { ...apiHeaders } }));
};
