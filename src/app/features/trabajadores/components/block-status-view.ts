import { BadgeColor } from '@shared/ui';
import { EmployeeBlockStatus } from '../models/employee.model';

interface BadgeView {
  readonly label: string;
  readonly color: BadgeColor;
}

/** Etiqueta y color de cada bloqueo en el historial del modal. */
export const BLOCK_STATUS_VIEW: Record<EmployeeBlockStatus, BadgeView> = {
  active: { label: 'Vigente', color: 'danger' },
  scheduled: { label: 'Programado', color: 'info' },
  expired: { label: 'Terminado', color: 'gray' },
  resolved: { label: 'Levantado', color: 'gray' },
};

/** Insignia del trabajador en la lista según su bloqueo activo. */
export const EMPLOYEE_BLOCK_BADGE: Record<'active' | 'scheduled', BadgeView> = {
  active: { label: 'Bloqueado', color: 'danger' },
  scheduled: { label: 'Bloqueo programado', color: 'info' },
};
