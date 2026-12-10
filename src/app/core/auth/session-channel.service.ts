import { DestroyRef, Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Session } from '@core/models';

/** Aviso entre pestañas de la misma app: tokens renovados o sesión cerrada. */
export type SessionMessage =
  | { readonly type: 'renewed'; readonly session: Session }
  | { readonly type: 'logout' };

const CHANNEL_NAME = 'im.session';
const REFRESH_LOCK = 'im.session.refresh';

/**
 * Coordina las pestañas abiertas: avisa renovaciones y cierres de sesión (BroadcastChannel) y hace que
 * solo una pestaña renueve a la vez (Web Locks). Si el navegador no los soporta, cada pestaña sigue sola.
 */
@Injectable({ providedIn: 'root' })
export class SessionChannelService {
  private readonly channel =
    typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(CHANNEL_NAME);
  private readonly listeners = new Set<(message: SessionMessage) => void>();

  constructor() {
    if (this.channel)
      this.channel.onmessage = ({ data }: MessageEvent<SessionMessage>) =>
        this.listeners.forEach((listener) => listener(data));
    inject(DestroyRef).onDestroy(() => this.channel?.close());
  }

  /** Avisa a las demás pestañas (la propia no lo recibe). */
  post(message: SessionMessage): void {
    this.channel?.postMessage(message);
  }

  /** Escucha los avisos de las demás pestañas. */
  listen(listener: (message: SessionMessage) => void): void {
    this.listeners.add(listener);
  }

  /** Ejecuta `work` cuando ninguna otra pestaña está renovando; libera el turno al terminar o cancelar. */
  exclusiveRefresh<T>(work: () => Observable<T>): Observable<T> {
    const locks = globalThis.navigator?.locks;
    if (!locks) return work();
    return new Observable<T>((subscriber) => {
      const aborter = new AbortController();
      locks
        .request(
          REFRESH_LOCK,
          { signal: aborter.signal },
          () =>
            new Promise<void>((release) => {
              const sub = work().subscribe({
                next: (value) => subscriber.next(value),
                error: (error: unknown) => {
                  release();
                  subscriber.error(error);
                },
                complete: () => {
                  release();
                  subscriber.complete();
                },
              });
              subscriber.add(() => {
                sub.unsubscribe();
                release();
              });
            }),
        )
        .catch((error: unknown) => {
          // Cancelado antes de obtener el turno: no es un error.
          if (!aborter.signal.aborted) subscriber.error(error);
        });
      return () => aborter.abort();
    });
  }
}
