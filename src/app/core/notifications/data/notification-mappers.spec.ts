import { describe, expect, it } from 'vitest';
import { toNotificationPage } from './notification-mappers';

const query = { page: 1, pageSize: 20 };

describe('toNotificationPage', () => {
  it('lee la respuesta vacía', () => {
    const body = { notifications: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } };
    expect(toNotificationPage(body, query)).toEqual({ items: [], total: 0, ...query });
  });

  it('lee los avisos y descarta los que no traen id', () => {
    const body = {
      notifications: [
        {
          id: 7,
          title: 'Solicitud por revisar',
          body: 'Espera tu revisión.',
          url: '/entry-trays/abc',
          is_read: false,
          created_at: '2026-12-23T10:00:00.000Z',
        },
        { title: 'Sin id' },
      ],
      pagination: { total: 30 },
    };
    expect(toNotificationPage(body, query)).toEqual({
      items: [
        {
          id: '7',
          title: 'Solicitud por revisar',
          body: 'Espera tu revisión.',
          url: '/entry-trays/abc',
          createdAt: '2026-12-23T10:00:00.000Z',
          read: false,
        },
      ],
      total: 30,
      ...query,
    });
  });

  it('sin url abre la bandeja del aviso', () => {
    const body = { notifications: [{ id: 1, data: { entry_tray_id: 'abc' }, read_at: '2026-12-23' }] };
    expect(toNotificationPage(body, query).items[0]).toMatchObject({
      url: '/entry-trays/abc',
      read: true,
    });
  });
});
