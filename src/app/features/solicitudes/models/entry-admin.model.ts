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
}

/** Solicitud completa para el administrador: datos y aprobadores. */
export interface EntryAdminDetail {
  readonly request: EntryRequestDetail;
  readonly approvers: readonly EntryApprover[];
}

const DECIDED: readonly string[] = ['APPROVED', 'COMPLETED', 'REJECTED'];

/** Solo se cambia al aprobador si la solicitud sigue abierta y su etapa aún no se decidió. */
export function canChangeApprover(requestStatus: string, approver: EntryApprover): boolean {
  return !isClosedStatus(requestStatus) && !DECIDED.includes(approver.estado.toUpperCase());
}
