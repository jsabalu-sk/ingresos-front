import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { APP_PATHS } from '@core/config/app-paths';
import { MIN_COMPANY_TERM_LENGTH } from '@core/tenant/company-search';
import { CompanyService } from '@core/tenant/company.service';
import { controlError } from '@shared/forms/form-errors';
import { minTrimmedLength } from '@shared/forms/validators';
import {
  ButtonComponent,
  FormFieldComponent,
  FormHeadingComponent,
  IconComponent,
  InputGroupComponent,
  Step,
  StepsComponent,
} from '@shared/ui';

@Component({
  selector: 'app-search-tenant-page',
  imports: [
    ReactiveFormsModule,
    StepsComponent,
    FormHeadingComponent,
    FormFieldComponent,
    InputGroupComponent,
    IconComponent,
    ButtonComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-1 flex-col gap-6' },
  templateUrl: './search-tenant.page.html',
})
export class SearchTenantPage {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly router = inject(Router);

  protected readonly steps: readonly Step[] = [
    { label: 'Empresa', state: 'current' },
    { label: 'Tu cuenta', state: 'pending' },
  ];
  protected readonly title = 'Todo empieza\ncon tu empresa';

  /** Catálogo completo de empresas; se carga al abrir la pantalla y la 02 lo reutiliza. */
  private readonly companies = inject(CompanyService);
  protected readonly catalog = rxResource({ stream: () => this.companies.list() });

  private readonly submitted = signal(false);

  protected readonly form = this.fb.group({
    term: ['', minTrimmedLength(MIN_COMPANY_TERM_LENGTH)],
  });

  /** Devuelve el mensaje de error del buscador, o null si no debe mostrarse. */
  protected termError(): string | null {
    return controlError(this.form.controls.term, this.submitted());
  }

  /** Valida el término y pasa a la selección de empresa. */
  protected submit(): void {
    this.submitted.set(true);
    if (this.form.invalid) return;
    const q = this.form.controls.term.value.trim();
    void this.router.navigate([APP_PATHS.selectTenant], { queryParams: { q } });
  }
}
