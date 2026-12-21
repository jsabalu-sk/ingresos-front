import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import { Company, NewCompany } from '@core/models';

interface CompanyDto {
  readonly company_id: number;
  readonly company_name: string;
  readonly company_description: string | null;
  readonly schema_name?: string | null;
}

/** Cuerpo de POST systems/add-company (AddCompanyDto). */
interface AddCompanyDto {
  readonly company_name: string;
  readonly company_description: string;
}

/** Convierte la empresa del backend al modelo del front. */
function toCompany(dto: CompanyDto): Company {
  return {
    id: String(dto.company_id),
    nombre: dto.company_name,
    descripcion: dto.company_description ?? undefined,
    esquema: dto.schema_name ?? undefined,
  };
}

/** Empresas de la plataforma en el backend (`systems/*`). */
@Injectable({ providedIn: 'root' })
export class CompanyRepository {
  private readonly api = inject(ApiService);

  list(): Observable<readonly Company[]> {
    return this.api
      .get<readonly CompanyDto[]>('systems/companies')
      .pipe(map((items) => items.map(toCompany)));
  }

  create(company: NewCompany): Observable<void> {
    return this.api
      .post<unknown, AddCompanyDto>('systems/add-company', {
        company_name: company.nombre.trim(),
        company_description: company.descripcion.trim(),
      })
      .pipe(map(() => undefined));
  }
}
