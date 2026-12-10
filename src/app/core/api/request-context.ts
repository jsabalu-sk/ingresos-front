import { HttpContext, HttpContextToken } from '@angular/common/http';

/** La pantalla que hizo la petición maneja sus errores: el interceptor no avisa ni cierra la sesión. */
export const HANDLED_BY_CALLER = new HttpContextToken<boolean>(() => false);

/** La petición sale sin `Authorization` (p. ej. el refresh con cookie httpOnly). */
export const WITHOUT_TOKEN = new HttpContextToken<boolean>(() => false);

/** Contexto para peticiones cuyos errores maneja quien llama. */
export function handledByCaller(context = new HttpContext()): HttpContext {
  return context.set(HANDLED_BY_CALLER, true);
}

/** Contexto para peticiones que no deben llevar el token de acceso. */
export function withoutToken(context = new HttpContext()): HttpContext {
  return context.set(WITHOUT_TOKEN, true);
}
