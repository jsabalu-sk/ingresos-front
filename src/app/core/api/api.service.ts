import { HttpClient, HttpContext, HttpEvent, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '@core/config/app-config.token';
import { QueryParams } from '@core/models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(APP_CONFIG).apiUrl;

  get<T>(path: string, params?: QueryParams, context?: HttpContext): Observable<T> {
    return this.http.get<T>(this.url(path), { params: this.toParams(params), context });
  }

  /** Descarga un archivo binario (con los mismos interceptores de sesión y empresa). */
  getBlob(path: string, params?: QueryParams): Observable<Blob> {
    return this.http.get(this.url(path), { params: this.toParams(params), responseType: 'blob' });
  }

  /** `context` opcional, ej. `handledByCaller()` para que el interceptor no maneje el error. */
  post<T, B = unknown>(path: string, body: B, context?: HttpContext): Observable<T> {
    return this.http.post<T>(this.url(path), body, { context });
  }

  put<T, B = unknown>(path: string, body: B): Observable<T> {
    return this.http.put<T>(this.url(path), body);
  }

  patch<T, B = unknown>(path: string, body: B, context?: HttpContext): Observable<T> {
    return this.http.patch<T>(this.url(path), body, { context });
  }

  /** DELETE; algunos servicios reciben el cuerpo en el DELETE (ej. entry-documents). */
  delete<T = void, B = unknown>(path: string, body?: B): Observable<T> {
    return this.http.delete<T>(this.url(path), body === undefined ? {} : { body });
  }

  /** Envía un formulario multipart y emite los eventos de progreso de la subida. */
  postFormWithProgress<T>(path: string, form: FormData): Observable<HttpEvent<T>> {
    return this.http.post<T>(this.url(path), form, { reportProgress: true, observe: 'events' });
  }

  private url(path: string): string {
    return `${this.baseUrl}/${path.replace(/^\//, '')}`;
  }

  private toParams(params?: QueryParams): HttpParams {
    let httpParams = new HttpParams();
    for (const [key, value] of Object.entries(params ?? {})) {
      if (value !== null && value !== undefined && value !== '') {
        httpParams = httpParams.set(key, String(value));
      }
    }
    return httpParams;
  }
}
