import { HttpErrorResponse } from '@angular/common/http';
import { HTTP_ERROR_MESSAGES, toApiError } from './api-error.mapper';

describe('toApiError', () => {
  it('usa el mensaje del backend si existe', () => {
    const error = new HttpErrorResponse({
      status: 422,
      error: { message: 'Monto inválido', errors: { monto: ['>0'] } },
    });
    expect(toApiError(error)).toEqual({
      status: 422,
      message: 'Monto inválido',
      fieldErrors: { monto: ['>0'] },
    });
  });

  it('usa el mensaje por código si el backend no envía uno', () => {
    expect(toApiError(new HttpErrorResponse({ status: 403 })).message).toBe(
      HTTP_ERROR_MESSAGES[403],
    );
  });

  it('une los mensajes cuando el backend envía una lista', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: { message: ['a inválido', 'b inválido'] },
    });
    expect(toApiError(error).message).toBe('a inválido b inválido');
  });

  it('agrupa cualquier 5xx como error de servidor', () => {
    expect(toApiError(new HttpErrorResponse({ status: 503 })).message).toBe(
      HTTP_ERROR_MESSAGES[500],
    );
  });
});
