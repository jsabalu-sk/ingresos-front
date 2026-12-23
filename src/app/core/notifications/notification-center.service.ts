import { DestroyRef, Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { Observable, catchError, firstValueFrom, forkJoin, map, of } from 'rxjs';
import { AuthService } from '@core/auth/auth.service';
import { Id } from '@core/models';
import { TenantService } from '@core/tenant/tenant.service';
import { NotificationRepository } from './data/notification.repository';
import { AppNotification, NotificationOwner } from './notification.model';

const CHANNEL_NAME = 'im.notifications';
/** Avisos que se piden para la campana; los sin leer se cuentan entre ellos (el backend no envía el total). */
const RECENT_COUNT = 20;

/** Últimos avisos del usuario en la empresa activa y su lectura: los usan la campana y la página de notificaciones. */
@Injectable({ providedIn: 'root' })
export class NotificationCenterService {
  private readonly repository = inject(NotificationRepository);
  private readonly auth = inject(AuthService);
  private readonly tenants = inject(TenantService);
  private readonly channel =
    typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(CHANNEL_NAME);
  private readonly _items = signal<readonly AppNotification[]>([]);
  private readonly _changes = signal(0);

  /** Usuario y empresa de la sesión; null sin sesión. */
  readonly owner = computed<NotificationOwner | null>(
    () => {
      const userId = this.auth.user()?.id;
      const companyId = this.tenants.currentId();
      return userId && companyId ? { userId: String(userId), companyId: String(companyId) } : null;
    },
    { equal: (a, b) => a?.userId === b?.userId && a?.companyId === b?.companyId },
  );
  readonly items = this._items.asReadonly();
  /** Aumenta cuando llega un aviso o cambia una lectura: la página recarga su lista. */
  readonly changes = this._changes.asReadonly();
  readonly unreadCount = computed(() => this._items().filter((n) => !n.read).length);

  constructor() {
    effect(() => {
      this.owner();
      untracked(() => {
        this._items.set([]);
        void this.reload();
      });
    });
    // Avisa sw.js cuando llega uno y las otras pestañas cuando se leen.
    if (this.channel) this.channel.onmessage = () => this.refresh();
    inject(DestroyRef).onDestroy(() => this.channel?.close());
  }

  /** Vuelve a pedir los últimos avisos. */
  refresh(): void {
    this._changes.update((n) => n + 1);
    void this.reload();
  }

  /** Marca como leídos los avisos indicados, también en las demás pestañas. Devuelve false si alguno falló. */
  async markRead(ids: readonly Id[]): Promise<boolean> {
    if (!ids.length || !this.owner()) return true;
    this._items.update((list) => list.map((n) => (ids.includes(n.id) ? { ...n, read: true } : n)));
    const saved = await firstValueFrom(forkJoin(ids.map((id) => this.saveRead(id))));
    this.refresh();
    this.channel?.postMessage('changed');
    return saved.every(Boolean);
  }

  private saveRead(id: Id): Observable<boolean> {
    return this.repository.markRead(id).pipe(
      map(() => true),
      catchError((error: unknown) => {
        console.warn('[avisos] No se pudo guardar la lectura', error);
        return of(false);
      }),
    );
  }

  private async reload(): Promise<void> {
    const owner = this.owner();
    if (!owner) return;
    try {
      const { items } = await firstValueFrom(
        this.repository.list({ page: 1, pageSize: RECENT_COUNT }),
      );
      // Si la sesión cambió mientras se leía, esta lista ya no corresponde.
      if (this.owner() === owner) this._items.set(items);
    } catch (error) {
      console.warn('[avisos] No se pudieron leer los avisos', error);
    }
  }
}
