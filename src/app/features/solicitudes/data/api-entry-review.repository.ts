import { inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ReviewTarget } from '../models/entry-request.model';
import { EntryRequestRepository } from './entry-request.repository';
import { EntryReviewRepository } from './entry-review.repository';

export class ApiEntryReviewRepository implements EntryReviewRepository {
  private readonly requests = inject(EntryRequestRepository);

  submit(target: ReviewTarget): Observable<void> {
    return this.requests.send(target.trayId);
  }
}
