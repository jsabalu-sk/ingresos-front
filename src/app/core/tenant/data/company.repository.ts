import { Observable } from 'rxjs';
import { Company, NewCompany } from '@core/models';

export abstract class CompanyRepository {
  abstract list(): Observable<readonly Company[]>;
  abstract create(company: NewCompany): Observable<void>;
}
