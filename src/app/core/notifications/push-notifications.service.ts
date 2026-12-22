import { Injectable, effect, inject, signal, untracked } from '@angular/core';
import { Observable, catchError, firstValueFrom, of, timeout } from 'rxjs';
import { AuthService } from '@core/auth/auth.service';
import { ApiError } from '@core/models';
import { StorageService } from '@core/services/storage.service';
import { NotificationStore } from './data/notification.store';
import { sameKey, toCreatePushSubscriptionDto, toKeyBytes } from './data/push-mappers';
import { PushRepository } from './data/push.repository';
import { NotificationCenterService } from './notification-center.service';
import { NotificationOwner, PushPermission } from './notification.model';

const WORKER_URL = '/sw.js';
/** Máximo que se espera al backend antes de cerrar la sesión. */
const RELEASE_TIMEOUT_MS = 2000;

/** Suscripción de este navegador: se activa con un clic, sigue a la sesión y se quita al salir. */
@Injectable({ providedIn: 'root' })
export class PushNotificationsService {
  private readonly repository = inject(PushRepository);
  private readonly store = inject(NotificationStore);
  private readonly center = inject(NotificationCenterService);
  private readonly auth = inject(AuthService);
  private readonly storage = inject(StorageService);

  private readonly _permission = signal<PushPermission>(readPermission());
  readonly permission = this._permission.asReadonly();

  /** Suscripción registrada en el backend, para quitarla al salir sin demoras. */
  private endpoint: string | null = null;
  /** Altas y bajas en orden, para que un login rápido no se cruce con la salida anterior. */
  private queue: Promise<void> = Promise.resolve();

  constructor() {
    this.auth.onBeforeLogout(() => this.release());
    effect(() => {
      const owner = this.center.owner();
      untracked(() => this.follow(owner));
    });
  }

  /** Lo llama el arranque de la app (provideCore): inyectarlo deja la suscripción siguiendo a la sesión. */
  start(): void {
    this._permission.set(readPermission());
  }

  /** Pide el permiso (debe venir de un clic) y registra el navegador. Devuelve false si el usuario no lo dio. */
  async enable(): Promise<boolean> {
    if (this.permission() === 'unsupported') return false;
    const permission = await Notification.requestPermission();
    const owner = this.center.owner();
    if (permission === 'granted' && owner) {
      try {
        await this.enqueue(() => this.subscribe(owner));
      } finally {
        this._permission.set(permission);
      }
      // Confirmación visible; si falla, la suscripción ya quedó hecha.
      this.repository.sendTest().subscribe({ error: () => undefined });
      return true;
    }
    this._permission.set(permission);
    return false;
  }

  /** Con sesión registra el navegador (si ya hay permiso); sin sesión lo da de baja. */
  private follow(owner: NotificationOwner | null): void {
    if (this.permission() !== 'granted') return;
    // Sesión guardada que aún se está recuperando: no es una salida.
    if (!owner && this.storage.get('session')) return;
    this.enqueue(() => (owner ? this.subscribe(owner) : this.unsubscribeBrowser())).catch(
      (error: unknown) => console.warn('[avisos] No se pudo actualizar la suscripción', error),
    );
  }

  private enqueue(task: () => Promise<void>): Promise<void> {
    const run = this.queue.then(task);
    this.queue = run.catch(() => undefined);
    return run;
  }

  private async subscribe(owner: NotificationOwner): Promise<void> {
    if (this.center.owner() !== owner) return;
    await this.store.setOwner(owner);
    const key = await firstValueFrom(this.repository.publicKey());
    if (!key) throw { status: 503, message: 'Falta la clave pública.' } satisfies ApiError;

    await navigator.serviceWorker.register(WORKER_URL);
    const { pushManager } = await navigator.serviceWorker.ready;
    const subscription = await this.browserSubscription(pushManager, toKeyBytes(key));
    // La sesión pudo cerrarse mientras tanto; la baja ya está en la cola.
    if (this.center.owner() !== owner) return;
    this.endpoint = subscription.endpoint;
    await firstValueFrom(
      this.repository.subscribe(
        toCreatePushSubscriptionDto(subscription.toJSON(), navigator.userAgent),
      ),
    );
  }

  /** Usa la suscripción del navegador o crea otra si no hay o si cambió la clave del backend. */
  private async browserSubscription(
    pushManager: PushManager,
    key: Uint8Array<ArrayBuffer>,
  ): Promise<PushSubscription> {
    const current = await pushManager.getSubscription();
    if (current && sameKey(current.options.applicationServerKey, key)) return current;
    await current?.unsubscribe();
    return pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  }

  /** Antes de salir, con el token vigente: quita el navegador en el backend. Un fallo no impide salir. */
  private release(): Observable<void> {
    const endpoint = this.endpoint;
    this.endpoint = null;
    if (!endpoint) return of(undefined);
    return this.repository.unsubscribe(endpoint).pipe(
      timeout(RELEASE_TIMEOUT_MS),
      catchError(() => of(undefined)),
    );
  }

  /** Baja en el navegador: aunque el backend no se entere, este equipo deja de recibir avisos del usuario anterior. */
  private async unsubscribeBrowser(): Promise<void> {
    this.endpoint = null;
    await this.store.setOwner(null);
    const registration = await navigator.serviceWorker.getRegistration(WORKER_URL);
    const subscription = await registration?.pushManager.getSubscription();
    await subscription?.unsubscribe();
  }
}

function readPermission(): PushPermission {
  const supported =
    typeof Notification !== 'undefined' &&
    typeof PushManager !== 'undefined' &&
    !!globalThis.navigator?.serviceWorker;
  return supported ? Notification.permission : 'unsupported';
}
