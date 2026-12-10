import { HttpErrorResponse } from '@angular/common/http';
import { ApiError } from '@core/models';

export const HTTP_ERROR_MESSAGES: Readonly<Record<number, string>> = {
  0: 'No se pudo conectar con el servidor.',
  400: 'La solicitud tiene datos inválidos.',
  401: 'Tu sesión ha expirado. Inicia sesión nuevamente.',
  403: 'No tienes permisos para realizar esta acción.',
  404: 'El recurso solicitado no existe.',
  409: 'El registro entra en conflicto con otro existente.',
  422: 'Revisa los datos ingresados.',
  500: 'Error interno del servidor.',
};

const DEFAULT_MESSAGE = 'Ocurrió un error inesperado.';

interface BackendErrorBody {
  message?: string | string[];
  errors?: Record<string, string[]>;
}

function isBackendErrorBody(value: unknown): value is BackendErrorBody {
  return typeof value === 'object' && value !== null;
}

/** Convierte un error HTTP en un ApiError tipado. */
export function toApiError(error: HttpErrorResponse): ApiError {
  const body = isBackendErrorBody(error.error) ? error.error : undefined;
  const fallback =
    HTTP_ERROR_MESSAGES[error.status] ??
    (error.status >= 500 ? HTTP_ERROR_MESSAGES[500] : DEFAULT_MESSAGE);
  return {
    status: error.status,
    message: (Array.isArray(body?.message) ? body.message.join(' ') : body?.message) || fallback,
    fieldErrors: body?.errors,
  };
}
