import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import { handledByCaller } from '@core/api/request-context';
import { Id, PagedResult } from '@core/models';
import { AppNotification } from '../notification.model';
import {
  NotificationQuery,
  UpdateNotificationReadStatusDto,
  toNotificationPage,
} from './notification-mappers';

const RESOURCE = 'notifications';

/** Avisos del usuario en la empresa de la sesión. Los errores los maneja quien llama. */
@Injectable({ providedIn: 'root' })
export class NotificationRepository {
  private readonly api = inject(ApiService);

  list(query: NotificationQuery): Observable<PagedResult<AppNotification>> {
    return this.api
      .get<unknown>(RESOURCE, { page: query.page, limit: query.pageSize }, handledByCaller())
      .pipe(map((body) => toNotificationPage(body, query)));
  }

  markRead(id: Id): Observable<void> {
    return this.api
      .patch<unknown, UpdateNotificationReadStatusDto>(
        `${RESOURCE}/${encodeURIComponent(id)}/read-status`,
        { is_read: true },
        handledByCaller(),
      )
      .pipe(map(() => undefined));
  }
}
