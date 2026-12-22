// Recibe los avisos del backend aunque la web esté cerrada. La base local la lee core/notifications/data/notification.store.ts.
const DB_NAME = 'im.notifications';
const DB_VERSION = 1;
const CHANNEL_NAME = 'im.notifications';
const MAX_STORED = 200;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => event.waitUntil(receive(event.data)));

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(openTarget(event.notification.data ?? {}));
});

/** Guarda el aviso para la campana y lo muestra; si no se puede guardar, se muestra igual. */
async function receive(data) {
  const message = readMessage(data);
  const id = crypto.randomUUID();
  const companyId = message.data?.company_id;
  const target = { id, url: message.url ?? '/', companyId: companyId == null ? '' : String(companyId) };
  try {
    target.companyId = await save(target, message);
  } catch (error) {
    console.warn('[sw] No se pudo guardar el aviso', error);
  }
  await self.registration.showNotification(message.title ?? 'Notificación', {
    body: message.body,
    tag: message.tag,
    renotify: !!message.tag,
    icon: '/icons/app-192.png',
    badge: '/icons/badge-72.png',
    data: target,
  });
}

function readMessage(data) {
  try {
    return data?.json() ?? {};
  } catch {
    return { body: data?.text() };
  }
}

/** Enfoca la web abierta y le pide navegar; si no hay ninguna, la abre. */
async function openTarget({ id = '', url = '/', companyId = '' }) {
  const tabs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  const tab = tabs.find((t) => t.visibilityState === 'visible') ?? tabs[0];
  if (tab) {
    await tab.focus();
    tab.postMessage({ type: 'push-navigate', id, url, companyId });
    return;
  }
  const params = new URLSearchParams({ aviso: id, ruta: url, empresa: companyId });
  await self.clients.openWindow(`/notificaciones/abrir?${params}`);
}

/** Guarda el aviso a nombre del usuario de la sesión, borra los más antiguos y devuelve la empresa del aviso. */
async function save(target, message) {
  const db = await openDb();
  try {
    const owner = await result(db.transaction('meta').objectStore('meta').get('owner'));
    const companyId = target.companyId || owner?.companyId || '';
    const tx = db.transaction('items', 'readwrite');
    const items = tx.objectStore('items');
    items.put({
      id: target.id,
      title: message.title ?? 'Notificación',
      body: message.body ?? '',
      url: target.url,
      userId: owner?.userId ?? '',
      companyId,
      receivedAt: Date.now(),
      read: false,
    });
    const stored = await result(items.getAll());
    stored
      .sort((a, b) => b.receivedAt - a.receivedAt)
      .slice(MAX_STORED)
      .forEach((old) => items.delete(old.id));
    await new Promise((resolve, reject) => {
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error);
    });
    announce();
    return companyId;
  } finally {
    db.close();
  }
}

function announce() {
  if (typeof BroadcastChannel === 'undefined') return;
  const channel = new BroadcastChannel(CHANNEL_NAME);
  channel.postMessage('changed');
  channel.close();
}

function openDb() {
  const request = indexedDB.open(DB_NAME, DB_VERSION);
  request.onupgradeneeded = () => {
    request.result.createObjectStore('items', { keyPath: 'id' });
    request.result.createObjectStore('meta');
  };
  return result(request);
}

function result(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
