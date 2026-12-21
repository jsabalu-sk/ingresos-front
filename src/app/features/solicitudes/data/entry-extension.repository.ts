import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import { Id, PagedResult } from '@core/models';
import {
  EntryExtension,
  ExtensionDecision,
  ExtensionListQuery,
  NewExtension,
} from '../models/entry-extension.model';
import {
  CreateExtensionDto,
  ReviewExtensionDto,
  toCreateExtensionDto,
  toEntryExtensions,
  toExtensionPage,
  toReviewExtensionDto,
} from './entry-extension-mappers';

const RESOURCE = 'entry-extensions';

/** Ampliaciones de la fecha fin de una solicitud: pedirlas, listarlas y aprobarlas o rechazarlas. */
@Injectable({ providedIn: 'root' })
export class EntryExtensionRepository {
  private readonly api = inject(ApiService);

  /** Ampliaciones de una solicitud (`entry-requests/{id}/extensions`; id = entry_request_id). */
  forRequest(requestId: Id): Observable<readonly EntryExtension[]> {
    return this.api
      .get<unknown>(`entry-requests/${encodeURIComponent(requestId)}/extensions`)
      .pipe(map(toEntryExtensions));
  }

  /** Todas las de la empresa, por estado. */
  list({ page, limit, status }: ExtensionListQuery): Observable<PagedResult<EntryExtension>> {
    return this.api
      .get<unknown>(RESOURCE, { page, limit, ...(status ? { status } : {}) })
      .pipe(map((body) => toExtensionPage(body, { page, limit })));
  }

  request(extension: NewExtension): Observable<void> {
    return this.api
      .post<unknown, CreateExtensionDto>(RESOURCE, toCreateExtensionDto(extension))
      .pipe(map(() => undefined));
  }

  decide(id: Id, decision: ExtensionDecision, comment: string): Observable<void> {
    return this.api
      .post<unknown, ReviewExtensionDto>(
        `${RESOURCE}/${encodeURIComponent(id)}/decision`,
        toReviewExtensionDto(decision, comment),
      )
      .pipe(map(() => undefined));
  }
}
