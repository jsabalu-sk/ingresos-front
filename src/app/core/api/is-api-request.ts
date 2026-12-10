import { HttpRequest } from '@angular/common/http';

/** Indica si la petición va al backend propio (para no enviar token ni headers a otros dominios). */
export function isApiRequest(req: HttpRequest<unknown>, apiUrl: string): boolean {
  const base = apiUrl.replace(/\/+$/, '');
  return req.url === base || req.url.startsWith(`${base}/`);
}
