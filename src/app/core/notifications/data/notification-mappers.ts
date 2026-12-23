import { Json, asJson, isJson, text } from '@core/data/json-utils';
import { PagedResult } from '@core/models';
import { AppNotification } from '../notification.model';

/** Página de avisos que se pide al backend (desde 1). */
export interface NotificationQuery {
  readonly page: number;
  readonly pageSize: number;
}

/** Cuerpo de PATCH /notifications/{id}/read-status (UpdateNotificationReadStatusDto). */
export interface UpdateNotificationReadStatusDto {
  readonly is_read: boolean;
}

// Los campos de cada aviso no están documentados: se aceptan los del aviso push (`url`, `data.entry_tray_id`).
function toNotification(item: Json): AppNotification | null {
  const id = text(item['notification_id'] ?? item['id']);
  if (!id) return null;
  const data = asJson(item['data']);
  const trayId = text(item['entry_tray_id'] ?? data['entry_tray_id']);
  return {
    id,
    title: text(item['title']) ?? 'Notificación',
    body: text(item['body'] ?? item['message']) ?? '',
    url:
      text(item['url'] ?? data['url']) ??
      (trayId ? `/entry-trays/${encodeURIComponent(trayId)}` : ''),
    createdAt: text(item['created_at']) ?? '',
    read: item['is_read'] === true || !!item['read_at'],
  };
}

/** Lee `{ notifications: [...], pagination: { page, limit, total, totalPages } }`. */
export function toNotificationPage(
  body: unknown,
  query: NotificationQuery,
): PagedResult<AppNotification> {
  const root = asJson(body);
  const list = root['notifications'];
  const items = (Array.isArray(list) ? list : [])
    .filter(isJson)
    .map(toNotification)
    .filter((n): n is AppNotification => n !== null);
  const total = Number(asJson(root['pagination'])['total']);
  return { items, total: total >= items.length ? total : items.length, ...query };
}
