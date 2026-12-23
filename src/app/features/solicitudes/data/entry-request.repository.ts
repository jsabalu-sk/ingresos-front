import { Injectable, inject } from '@angular/core';
import { Observable, map, throwError } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import { asList, isJson } from '@core/data/json-utils';
import { Person, SearchCustomerDto, toPerson, toSearchCustomerDto } from '@core/people';
import { ApiError, PagedResult } from '@core/models';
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
} from '../models';
import {
  AddCustomerToEntryDto,
  CreateEntryDocumentDto,
  DisableCustomersDto,
  EvaluateDocumentDto,
  EvaluateEntryCustomersDto,
  ResponseEvaluationDto,
  SendTraysDto,
  CreateEntryDto,
  toAddCustomerToEntryDto,
  toCreateEntryDocumentDto,
  toCreateEntryDto,
  toCreatedEntryRequest,
  toEntryDocument,
  toEntryPerson,
  toEntryRequestDetail,
  toEntryStage,
  toEntryTrayPage,
} from './entry-mappers';

@Injectable({ providedIn: 'root' })
export class EntryRequestRepository {
  private readonly api = inject(ApiService);

  create(request: NewEntryRequest): Observable<CreatedEntryRequest> {
    return this.api
      .post<unknown, CreateEntryDto>('entry-create', toCreateEntryDto(request))
      .pipe(map(toCreatedEntryRequest));
  }

  /** Bandeja del perfil indicado, paginada y con filtros opcionales. */
  list(query: EntryTrayQuery): Observable<PagedResult<EntryTray>> {
    return this.api
      .get<unknown>('entry-trays/list', {
        tray_profile: query.profile,
        page: query.page,
        limit: query.limit,
        order_number: query.orderNumber,
        document_provider: query.providerDocument,
      })
      .pipe(map((body) => toEntryTrayPage(body, query)));
  }

  /** Detalle de la solicitud desde una bandeja (`entry_tray_id`). */
  detail(trayId: string): Observable<EntryRequestDetail> {
    return this.api
      .get<unknown>('entry-trays/info', { entry_tray_id: trayId })
      .pipe(map(toEntryRequestDetail));
  }

  /** Documentos cargados en la solicitud, con el estado que ve el perfil de la bandeja. */
  documents(trayId: string): Observable<readonly EntryDocument[]> {
    return this.api
      .get<unknown>(`entry-documents/${encodeURIComponent(trayId)}`)
      .pipe(map((body) => asList(body).map(toEntryDocument)));
  }

  /** Registra un archivo subido como documento de la solicitud; devuelve el documento creado. */
  // La respuesta de creación no trae url_name/url_storage; se completan con lo que ya sabe la pantalla.
  addDocument(document: NewEntryDocument): Observable<EntryDocument> {
    return this.api
      .post<unknown, CreateEntryDocumentDto>('entry-documents', toCreateEntryDocumentDto(document))
      .pipe(map(toEntryDocument));
  }

  /** Quita un documento de la solicitud. */
  removeDocument(trayId: string, documentId: string): Observable<void> {
    return this.api.delete<void>('entry-documents', {
      entry_tray_id: trayId,
      entry_document_id: documentId,
    });
  }

  /** Aprueba u observa un documento desde la bandeja de un revisor. */
  // Responde el documento con su nuevo status_final; la pantalla recarga la lista.
  evaluateDocument(
    trayId: string,
    documentId: string,
    result: DocumentEvaluation,
  ): Observable<void> {
    return this.api
      .post<unknown, EvaluateDocumentDto>('entry-documents/evaluate', {
        entry_tray_id: trayId,
        entry_document_id: documentId,
        evaluation_result: result,
      })
      .pipe(map(() => undefined));
  }

  /** Personas registradas en la solicitud, con sus requisitos. */
  people(trayId: string): Observable<readonly EntryPerson[]> {
    return this.api
      .get<unknown>(`entry-customers/${encodeURIComponent(trayId)}`)
      .pipe(map((body) => asList(body).map(toEntryPerson)));
  }

  /** Busca una persona ya registrada por documento exacto (para autocompletar); null si no existe. */
  // POST /entry-customers/search → 201 [{ customer_id, type_document, document_number, first_name, ... }] o [].
  findPerson(tipoDocumento: string, numeroDocumento: string): Observable<Person | null> {
    return this.api
      .post<unknown, SearchCustomerDto>(
        'entry-customers/search',
        toSearchCustomerDto(tipoDocumento, numeroDocumento),
      )
      .pipe(
        map((body) => {
          const found = asList(body).find(isJson);
          return found ? toPerson(found) : null;
        }),
      );
  }

  /** Registra a una persona que ingresará. */
  // Responde { entry_customer_id, entry_request_id, customer_id }; la pantalla recarga la lista.
  addPerson(person: NewEntryPerson): Observable<void> {
    return this.api
      .post<unknown, AddCustomerToEntryDto>('entry-customers', toAddCustomerToEntryDto(person))
      .pipe(map(() => undefined));
  }

  /** Edita los datos de una persona. Sin servicio aún (pendientes con backend 31): avisa y no guarda. */
  updatePerson(_personId: string, _person: NewEntryPerson): Observable<void> {
    const error: ApiError = {
      status: 501,
      message: 'Aún no se puede guardar: falta el servicio para editar personas. No se hizo ningún cambio.',
    };
    return throwError(() => error);
  }

  /** Deshabilita (`disabled: true`) o vuelve a habilitar personas de la solicitud. Solo el Gestor. */
  // El mismo PUT deshabilita o habilita según `type_disable`.
  setDisabled(trayId: string, personIds: readonly string[], disabled: boolean): Observable<void> {
    return this.api
      .put<unknown, DisableCustomersDto>('entry-customers/disable', {
        entry_tray_id: trayId,
        entry_customer_ids: personIds,
        type_disable: disabled ? 'DISABLE' : 'ENABLE',
      })
      .pipe(map(() => undefined));
  }

  /** El solicitante envía (o reenvía) la solicitud a revisión. */
  send(trayId: string): Observable<void> {
    return this.api
      .post<unknown, SendTraysDto>('entry-trays/send', { entry_tray_id: trayId })
      .pipe(map(() => undefined));
  }

  /** El solicitante responde un requisito de persona (para FILE, la clave del archivo subido). */
  respondPersonRequirement(evaluationId: string, response: string): Observable<void> {
    return this.api
      .post<unknown, ResponseEvaluationDto>('entry-customers/response-evaluation', {
        entry_customer_evaluation_id: evaluationId,
        evaluation_response: response,
      })
      .pipe(map(() => undefined));
  }

  /** El revisor aprueba u observa (REVERT, con comentario) un requisito de persona. */
  // REVERT = observar; el comentario solo se envía si hay texto.
  evaluatePersonRequirement(
    trayId: string,
    evaluationId: string,
    result: DocumentEvaluation,
    comment?: string,
  ): Observable<void> {
    const body: EvaluateEntryCustomersDto = {
      entry_tray_id: trayId,
      entry_customer_evaluation_id: evaluationId,
      evaluation_result: result,
      // El backend valida `comment` como texto siempre (400 "comment must be a string" si falta): vacío al aprobar.
      comment: comment?.trim() ?? '',
    };
    return this.api
      .post<unknown, EvaluateEntryCustomersDto>('entry-customers/evaluate', body)
      .pipe(map(() => undefined));
  }

  /** Etapas del ciclo de aprobación de la solicitud. */
  stages(trayId: string): Observable<readonly EntryStage[]> {
    return this.api
      .get<unknown>('entry-trays/cicle', { entry_tray_id: trayId })
      .pipe(map((body) => asList(body).map(toEntryStage)));
  }
}
