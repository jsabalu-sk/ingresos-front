import { IconName } from '@shared/ui';
import { DashboardSummary } from './models/dashboard.model';

/** Indicador del Inicio: cuántas solicitudes hay en un grupo de estados. */
export interface HomeIndicator {
  readonly label: string;
  readonly count: number;
  readonly icon: IconName;
  /** Color del texto y fondo del icono. */
  readonly textClass: string;
  readonly iconClass: string;
}

/** Grupos de estado que se muestran en el Inicio (el total va aparte). */
const GROUPS: readonly {
  readonly label: string;
  readonly icon: IconName;
  readonly textClass: string;
  readonly iconClass: string;
  readonly key: Exclude<keyof DashboardSummary, 'total'>;
}[] = [
  {
    label: 'Por completar',
    icon: 'file-text',
    textClass: 'text-warning',
    iconClass: 'bg-warning-soft',
    key: 'pending',
  },
  {
    label: 'En revisión',
    icon: 'clock',
    textClass: 'text-info',
    iconClass: 'bg-info-soft',
    key: 'inReview',
  },
  {
    label: 'Aprobadas',
    icon: 'check-circle',
    textClass: 'text-success',
    iconClass: 'bg-success-soft',
    key: 'approved',
  },
  {
    label: 'Observadas',
    icon: 'alert-circle',
    textClass: 'text-danger',
    iconClass: 'bg-danger-soft',
    key: 'observed',
  },
];

/** Indicadores del Inicio a partir de los conteos del backend. */
export function homeIndicators(summary: DashboardSummary): readonly HomeIndicator[] {
  return GROUPS.map(({ key, ...group }) => ({ ...group, count: summary[key] }));
}
