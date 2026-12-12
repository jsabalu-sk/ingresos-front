import { Observable } from 'rxjs';
import { Id, PagedResult } from '@core/models';
import { ApproverAssignment, ApproverQuery, NewApproverAssignment } from '../models/approver.model';

/** Asociaciones usuario ↔ sede por perfil aprobador. */
export abstract class ApproversRepository {
  abstract list(query: ApproverQuery): Observable<PagedResult<ApproverAssignment>>;
  abstract create(assignment: NewApproverAssignment): Observable<void>;
  /** Quita una asociación por su `association_id`. */
  abstract remove(id: Id): Observable<void>;
}
