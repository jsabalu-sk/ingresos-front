import { inject } from '@angular/core';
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
import { EntryExtensionRepository } from './entry-extension.repository';

const RESOURCE = 'entry-extensions';

export class ApiEntryExtensionRepository implements EntryExtensionRepository {
  private readonly api = inject(ApiService);

  forRequest(requestId: Id): Observable<readonly EntryExtension[]> {
    return this.api
      .get<unknown>(`entry-requests/${encodeURIComponent(requestId)}/extensions`)
      .pipe(map(toEntryExtensions));
  }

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
