import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { APP_CONFIG } from '@core/config/app-config.token';
import { TenantService } from '@core/tenant/tenant.service';
import { isApiRequest } from './is-api-request';

/** Agrega la empresa activa a toda petición dirigida al backend. */
export const tenantInterceptor: HttpInterceptorFn = (req, next) => {
  const tenantId = inject(TenantService).currentId();
  const { apiUrl, tenantHeader } = inject(APP_CONFIG);
  if (!tenantId || !isApiRequest(req, apiUrl)) return next(req);
  return next(req.clone({ setHeaders: { [tenantHeader]: tenantId } }));
};
