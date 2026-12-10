import { Observable } from 'rxjs';
import { Id, PagedResult } from '@core/models';
import {
  ApproverAssignment,
  ApproverQuery,
  ApproverUserOption,
  NewApproverAssignment,
} from '../models/approver.model';

/** Asociaciones usuario ↔ sede por perfil aprobador. */
export abstract class ApproversRepository {
  abstract list(query: ApproverQuery): Observable<PagedResult<ApproverAssignment>>;
  abstract create(assignment: NewApproverAssignment): Observable<void>;
  /** Quita una asociación por su `association_id`. */
  abstract remove(id: Id): Observable<void>;
  /** Usuarios con rol aprobador para elegir en el modal (`mantainer/list-approvers`). */
  abstract users(): Observable<readonly ApproverUserOption[]>;
}
