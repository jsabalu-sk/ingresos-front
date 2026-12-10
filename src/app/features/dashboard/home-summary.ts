import { StatusColor } from '@core/entries';
import { DashboardSummary } from './models/dashboard.model';

/** Indicador del Inicio: cuántas solicitudes hay en un grupo de estados. */
export interface HomeIndicator {
  readonly label: string;
  readonly count: number;
  readonly color: StatusColor;
}

/** Grupos de estado que se muestran en el Inicio (el total va aparte). */
const GROUPS: readonly {
  readonly label: string;
  readonly color: StatusColor;
  readonly key: Exclude<keyof DashboardSummary, 'total'>;
}[] = [
  { label: 'Por completar', color: 'slate', key: 'pending' },
  { label: 'En revisión', color: 'info', key: 'inReview' },
  { label: 'Aprobadas', color: 'success', key: 'approved' },
  { label: 'Observadas', color: 'danger', key: 'observed' },
];

/** Indicadores del Inicio a partir de los conteos del backend. */
export function homeIndicators(summary: DashboardSummary): readonly HomeIndicator[] {
  return GROUPS.map(({ label, color, key }) => ({ label, color, count: summary[key] }));
}
