import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import { TrayProfile } from '@core/config/profiles';
import { asList } from '@core/data/json-utils';
import { toEntryTray } from '@features/solicitudes/data/entry-mappers';
import { EntryTray } from '@features/solicitudes/models/entry-request.model';
import { DashboardSummary } from '../models/dashboard.model';
import { toDashboardSummary } from './dashboard-mappers';
import { DashboardRepository } from './dashboard.repository';

@Injectable()
export class ApiDashboardRepository implements DashboardRepository {
  private readonly api = inject(ApiService);

  summary(profile: TrayProfile): Observable<DashboardSummary> {
    return this.api
      .get<unknown>(`entry-dashboard/stack/${encodeURIComponent(profile)}`)
      .pipe(map(toDashboardSummary));
  }

  // Mismas filas que entry-trays/list.
  latest(profile: TrayProfile): Observable<readonly EntryTray[]> {
    return this.api
      .get<unknown>(`entry-dashboard/last-entries/${encodeURIComponent(profile)}`)
      .pipe(map((body) => asList(body).map(toEntryTray)));
  }
}
