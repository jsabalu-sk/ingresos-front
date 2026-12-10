import { Observable } from 'rxjs';
import { TrayProfile } from '@core/config/profiles';
import { EntryTray } from '@features/solicitudes/models/entry-request.model';
import { DashboardSummary } from '../models/dashboard.model';

/** Datos del Inicio (P-01) por perfil de bandeja. */
export abstract class DashboardRepository {
  /** Conteos por estado de la bandeja. */
  abstract summary(profile: TrayProfile): Observable<DashboardSummary>;
  /** Últimas solicitudes de la bandeja. */
  abstract latest(profile: TrayProfile): Observable<readonly EntryTray[]>;
}
