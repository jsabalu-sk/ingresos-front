import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import { TrayProfile } from '@core/config/profiles';
import { asList } from '@core/data/json-utils';
import { toEntryTray } from '@features/solicitudes/data/entry-mappers';
import { EntryTray } from '@features/solicitudes/models';
import { DashboardSummary } from '../models/dashboard.model';
import { toDashboardSummary } from './dashboard-mappers';

/** Datos del Inicio (P-01) por perfil de bandeja. */
@Injectable({ providedIn: 'root' })
export class DashboardRepository {
  private readonly api = inject(ApiService);

  /** Conteos por estado de la bandeja. */
  summary(profile: TrayProfile): Observable<DashboardSummary> {
    return this.api
      .get<unknown>(`entry-dashboard/stack/${encodeURIComponent(profile)}`)
      .pipe(map(toDashboardSummary));
  }

  /** Últimas solicitudes de la bandeja. */
  // Mismas filas que entry-trays/list.
  latest(profile: TrayProfile): Observable<readonly EntryTray[]> {
    return this.api
      .get<unknown>(`entry-dashboard/last-entries/${encodeURIComponent(profile)}`)
      .pipe(map((body) => asList(body).map(toEntryTray)));
  }
}
