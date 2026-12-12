import { Observable } from 'rxjs';
import { ApproverUserOption } from './approver-user.model';

/** Usuarios con rol aprobador de la empresa activa (Aprobadores y Administración de solicitudes). */
export abstract class ApproverUserRepository {
  abstract list(): Observable<readonly ApproverUserOption[]>;
}
