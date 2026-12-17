import { Id } from '@core/models';
import { EntryRequestDetail } from './entry-request.model';
import { isClosedStatus } from './entry-review.model';

/** Persona que aprueba una etapa de la solicitud. */
export interface EntryApprover {
  /** `entry_tray_id` de la bandeja del aprobador: identifica la etapa al cambiarlo. */
  readonly id: Id;
  /** Código de perfil (`tray_profile`, ej. user_gestor). */
  readonly perfil: string;
  readonly usuarioId: Id;
  readonly nombre: string;
  readonly email: string;
  readonly estado: string;
  /** `tray_type`: approver, uploader o viewer. Solo se cambia quien aprueba. */
  readonly tipo: string;
}

/** Solicitud completa para el administrador: datos y aprobadores. */
export interface EntryAdminDetail {
  readonly request: EntryRequestDetail;
  readonly approvers: readonly EntryApprover[];
}

const DECIDED: readonly string[] = ['APPROVED', 'COMPLETED', 'REJECTED'];

/** Solo bandejas de aprobador con la etapa sin decidir; la solicitud bloquea solo si se sabe cerrada. */
export function canChangeApprover(requestStatus: string, approver: EntryApprover): boolean {
  if (!approver.id || !approver.estado || approver.tipo.toLowerCase() !== 'approver') return false;
  if (requestStatus && isClosedStatus(requestStatus)) return false;
  return !DECIDED.includes(approver.estado.toUpperCase());
}
