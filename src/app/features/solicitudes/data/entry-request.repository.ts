import { Person } from '@core/people';
import { Observable } from 'rxjs';
import { PagedResult } from '@core/models';
import {
  CreatedEntryRequest,
  DocumentEvaluation,
  EntryDocument,
  EntryPerson,
  EntryRequestDetail,
  EntryStage,
  EntryTray,
  EntryTrayQuery,
  NewEntryDocument,
  NewEntryPerson,
  NewEntryRequest,
} from '../models/entry-request.model';

export abstract class EntryRequestRepository {
  abstract create(request: NewEntryRequest): Observable<CreatedEntryRequest>;
  /** Bandeja del perfil indicado, paginada y con filtros opcionales. */
  abstract list(query: EntryTrayQuery): Observable<PagedResult<EntryTray>>;
  /** Detalle de la solicitud desde una bandeja (`entry_tray_id`). */
  abstract detail(trayId: string): Observable<EntryRequestDetail>;
  /** Documentos cargados en la solicitud, con el estado que ve el perfil de la bandeja. */
  abstract documents(trayId: string): Observable<readonly EntryDocument[]>;
  /** Registra un archivo subido como documento de la solicitud; devuelve el documento creado. */
  abstract addDocument(document: NewEntryDocument): Observable<EntryDocument>;
  /** Quita un documento de la solicitud. */
  abstract removeDocument(trayId: string, documentId: string): Observable<void>;
  /** Aprueba u observa un documento desde la bandeja de un revisor. */
  abstract evaluateDocument(
    trayId: string,
    documentId: string,
    result: DocumentEvaluation,
  ): Observable<void>;
  /** Personas registradas en la solicitud, con sus requisitos. */
  abstract people(trayId: string): Observable<readonly EntryPerson[]>;
  /** Busca una persona ya registrada por documento exacto (para autocompletar); null si no existe. */
  abstract findPerson(tipoDocumento: string, numeroDocumento: string): Observable<Person | null>;
  /** Registra a una persona que ingresará. */
  abstract addPerson(person: NewEntryPerson): Observable<void>;
  /** Deshabilita (`disabled: true`) o vuelve a habilitar personas de la solicitud. Solo el Gestor. */
  abstract setDisabled(
    trayId: string,
    personIds: readonly string[],
    disabled: boolean,
  ): Observable<void>;
  /** El solicitante envía (o reenvía) la solicitud a revisión. */
  abstract send(trayId: string): Observable<void>;
  /** El solicitante responde un requisito de persona (para FILE, la clave del archivo subido). */
  abstract respondPersonRequirement(evaluationId: string, response: string): Observable<void>;
  /** El revisor aprueba u observa (REVERT, con comentario) un requisito de persona. */
  abstract evaluatePersonRequirement(
    trayId: string,
    evaluationId: string,
    result: DocumentEvaluation,
    comment?: string,
  ): Observable<void>;
  /** Etapas del ciclo de aprobación de la solicitud. */
  abstract stages(trayId: string): Observable<readonly EntryStage[]>;
}
