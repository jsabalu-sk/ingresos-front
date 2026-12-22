import { Injectable } from '@angular/core';
import { Id } from '@core/models';
import { AppNotification, NotificationOwner } from '../notification.model';

// Misma base que public/sw.js: si cambia aquí, cambiar allá.
const DB_NAME = 'im.notifications';
const DB_VERSION = 1;

/** Avisos recibidos en este navegador (IndexedDB); el backend aún no tiene un servicio para listarlos. */
@Injectable({ providedIn: 'root' })
export class NotificationStore {
  /** Avisos de ese usuario en esa empresa, del más reciente al más antiguo. */
  async list(owner: NotificationOwner): Promise<readonly AppNotification[]> {
    const all = await this.run('items', 'readonly', (items) =>
      result<AppNotification[]>(items.getAll()),
    );
    return (all ?? [])
      .filter((n) => n.userId === owner.userId && n.companyId === owner.companyId)
      .sort((a, b) => b.receivedAt - a.receivedAt);
  }

  /** Marca los avisos como leídos. */
  async markRead(ids: readonly Id[]): Promise<void> {
    await this.run('items', 'readwrite', async (items) => {
      for (const id of ids) {
        const item = await result<AppNotification | undefined>(items.get(id));
        if (item) items.put({ ...item, read: true });
      }
    });
  }

  /** Indica a nombre de quién se guardan los avisos que lleguen; null al salir. */
  async setOwner(owner: NotificationOwner | null): Promise<void> {
    await this.run('meta', 'readwrite', async (meta) => {
      if (owner) meta.put(owner, 'owner');
      else meta.delete('owner');
    });
  }

  /** Ejecuta el trabajo en una transacción y espera a que se guarde; undefined si no hay IndexedDB. */
  private async run<T>(
    name: 'items' | 'meta',
    mode: IDBTransactionMode,
    work: (store: IDBObjectStore) => Promise<T>,
  ): Promise<T | undefined> {
    if (typeof indexedDB === 'undefined') return undefined;
    const db = await openDb();
    try {
      const tx = db.transaction(name, mode);
      const done = new Promise<void>((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error);
      });
      const [value] = await Promise.all([work(tx.objectStore(name)), done]);
      return value;
    } finally {
      db.close();
    }
  }
}

function openDb(): Promise<IDBDatabase> {
  const request = indexedDB.open(DB_NAME, DB_VERSION);
  request.onupgradeneeded = () => {
    request.result.createObjectStore('items', { keyPath: 'id' });
    request.result.createObjectStore('meta');
  };
  return result(request);
}

function result<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
