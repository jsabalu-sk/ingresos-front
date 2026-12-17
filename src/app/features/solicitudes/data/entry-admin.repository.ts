import { Observable } from 'rxjs';
import { ApproverUserOption } from '@core/approvers';
import { Id, PagedResult } from '@core/models';
import { EntryAdminDetail } from '../models/entry-admin.model';
import { EntryListQuery, EntryTray } from '../models';

/** Administración de solicitudes: todas las de la empresa, sin perfil de bandeja. */
export abstract class EntryAdminRepository {
  /** El `id` de cada fila es el de la solicitud (`entry_request_id`), no el de una bandeja. */
  abstract list(query: EntryListQuery): Observable<PagedResult<EntryTray>>;
  abstract detail(requestId: Id): Observable<EntryAdminDetail>;
  /** Usuarios que pueden aprobar esa solicitud. */
  abstract candidates(requestId: Id): Observable<readonly ApproverUserOption[]>;
  /** Cambia a la persona que aprueba una etapa, solo en esa solicitud. */
  abstract changeApprover(approverId: Id, userId: Id): Observable<void>;
}
