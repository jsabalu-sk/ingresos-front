import { DestroyRef, Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { AuthService } from '@core/auth/auth.service';
import { Id } from '@core/models';
import { TenantService } from '@core/tenant/tenant.service';
import { NotificationStore } from './data/notification.store';
import { AppNotification, NotificationOwner } from './notification.model';

const CHANNEL_NAME = 'im.notifications';

/** Avisos del usuario en la empresa activa: los usan la campana y la página de notificaciones. */
@Injectable({ providedIn: 'root' })
export class NotificationCenterService {
  private readonly store = inject(NotificationStore);
  private readonly auth = inject(AuthService);
  private readonly tenants = inject(TenantService);
  private readonly channel =
    typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(CHANNEL_NAME);
  private readonly _items = signal<readonly AppNotification[]>([]);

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
    if (this.channel) this.channel.onmessage = () => void this.reload();
    inject(DestroyRef).onDestroy(() => this.channel?.close());
  }

  /** Marca como leídos los avisos indicados, también en las demás pestañas. */
  async markRead(ids: readonly Id[]): Promise<void> {
    if (!ids.length) return;
    this._items.update((list) => list.map((n) => (ids.includes(n.id) ? { ...n, read: true } : n)));
    try {
      await this.store.markRead(ids);
      this.channel?.postMessage('changed');
    } catch (error) {
      console.warn('[avisos] No se pudo guardar la lectura', error);
    }
  }

  /** Marca todos los avisos como leídos. */
  markAllRead(): Promise<void> {
    return this.markRead(
      this._items()
        .filter((n) => !n.read)
        .map((n) => n.id),
    );
  }

  private async reload(): Promise<void> {
    const owner = this.owner();
    if (!owner) return;
    try {
      const items = await this.store.list(owner);
      // Si la sesión cambió mientras se leía, esta lista ya no corresponde.
      if (this.owner() === owner) this._items.set(items);
    } catch (error) {
      console.warn('[avisos] No se pudieron leer los avisos', error);
    }
  }
}
