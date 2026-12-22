import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import { handledByCaller } from '@core/api/request-context';
import {
  CreatePushSubscriptionDto,
  RemovePushSubscriptionDto,
  toPublicKey,
} from './push-mappers';

const RESOURCE = 'notifications/push';

/** Registro de este navegador para recibir avisos. Los errores los maneja quien llama. */
@Injectable({ providedIn: 'root' })
export class PushRepository {
  private readonly api = inject(ApiService);

  /** Clave pública para suscribirse; 503 si el backend no la tiene configurada. */
  publicKey(): Observable<string> {
    return this.api
      .get<unknown>(`${RESOURCE}/public-key`, undefined, handledByCaller())
      .pipe(map(toPublicKey));
  }

  /** Registra el navegador para el usuario y la empresa de la sesión. */
  subscribe(subscription: CreatePushSubscriptionDto): Observable<void> {
    return this.api
      .post<unknown, CreatePushSubscriptionDto>(
        `${RESOURCE}/subscriptions`,
        subscription,
        handledByCaller(),
      )
      .pipe(map(() => undefined));
  }

  /** Quita el navegador (al cerrar sesión). */
  unsubscribe(endpoint: string): Observable<void> {
    return this.api
      .post<unknown, RemovePushSubscriptionDto>(
        `${RESOURCE}/subscriptions/remove`,
        { endpoint },
        handledByCaller(),
      )
      .pipe(map(() => undefined));
  }

  /** Pide un aviso de prueba a los navegadores del usuario. */
  sendTest(): Observable<void> {
    return this.api
      .post<unknown>(`${RESOURCE}/test`, {}, handledByCaller())
      .pipe(map(() => undefined));
  }
}
