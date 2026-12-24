// Recibe los avisos del backend aunque la web esté cerrada y muestra "Sin conexión" si no hay internet. No guarda datos ni pantallas.
const CHANNEL_NAME = 'im.notifications';
/** Base donde se guardaban los avisos antes de que la API los listara. */
const OLD_DB_NAME = 'im.notifications';
/** Cambiar el número al modificar offline.html. */
const OFFLINE_CACHE = 'ingresa-offline-1';
const OFFLINE_URL = '/offline.html';

self.addEventListener('install', (event) => {
  self.skipWaiting();
  // Si no se puede guardar, los avisos deben funcionar igual.
  event.waitUntil(saveOfflinePage().catch(() => undefined));
});
self.addEventListener('activate', (event) => {
  indexedDB.deleteDatabase(OLD_DB_NAME);
  event.waitUntil(Promise.all([self.clients.claim(), deleteOldCaches()]));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.mode !== 'navigate' || request.method !== 'GET') return;
  if (new URL(request.url).pathname.startsWith('/api/')) return;
  event.respondWith(fetch(request).catch(offlinePage));
});

self.addEventListener('push', (event) => event.waitUntil(receive(event.data)));

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(openTarget(event.notification.data ?? {}));
});

/** Guarda una copia limpia: una respuesta redirigida no sirve para abrir una página. */
async function saveOfflinePage() {
  const response = await fetch(OFFLINE_URL, { cache: 'reload' });
  if (!response.ok) return;
  const cache = await caches.open(OFFLINE_CACHE);
  const headers = { 'Content-Type': 'text/html; charset=utf-8' };
  await cache.put(OFFLINE_URL, new Response(await response.text(), { headers }));
}

async function offlinePage() {
  return (await caches.match(OFFLINE_URL)) ?? Response.error();
}

async function deleteOldCaches() {
  const names = await caches.keys();
  const old = names.filter((n) => n.startsWith('ingresa-offline-') && n !== OFFLINE_CACHE);
  await Promise.all(old.map((n) => caches.delete(n)));
}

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
