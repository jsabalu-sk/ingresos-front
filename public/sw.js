// Recibe los avisos del backend aunque la web esté cerrada. La lista la da la API (core/notifications).
const CHANNEL_NAME = 'im.notifications';
/** Base donde se guardaban los avisos antes de que la API los listara. */
const OLD_DB_NAME = 'im.notifications';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  indexedDB.deleteDatabase(OLD_DB_NAME);
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => event.waitUntil(receive(event.data)));

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(openTarget(event.notification.data ?? {}));
});

/** Muestra el aviso y pide a la web abierta que actualice la campana. */
async function receive(data) {
  const message = readMessage(data);
  const { company_id: companyId, notification_id: id } = message.data ?? {};
  const target = {
    id: id == null ? '' : String(id),
    url: message.url ?? '/',
    companyId: companyId == null ? '' : String(companyId),
  };
  announce();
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

function announce() {
  if (typeof BroadcastChannel === 'undefined') return;
  const channel = new BroadcastChannel(CHANNEL_NAME);
  channel.postMessage('changed');
  channel.close();
}
