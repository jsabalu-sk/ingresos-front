import { ChangeDetectionStrategy, Component, OnInit, computed, inject, input } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { APP_PATHS } from '@core/config/app-paths';
import { Company } from '@core/models';
import {
  MIN_COMPANY_TERM_LENGTH,
  filterCompanies,
  isSearchableTerm,
} from '@core/tenant/company-search';
import { CompanyService } from '@core/tenant/company.service';
import {
  FormFieldComponent,
  FormHeadingComponent,
  IconComponent,
  InputGroupComponent,
  SpinnerComponent,
  Step,
  StepsComponent,
} from '@shared/ui';

@Component({
  selector: 'app-select-tenant-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    StepsComponent,
    FormHeadingComponent,
    FormFieldComponent,
    InputGroupComponent,
    IconComponent,
    SpinnerComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  templateUrl: './select-tenant.page.html',
})
export class SelectTenantPage implements OnInit {
  /** Término recibido desde la pantalla de búsqueda (?q=). */
  readonly q = input<string>();

  private readonly companies = inject(CompanyService);
  private readonly router = inject(Router);

  protected readonly paths = APP_PATHS;
  protected readonly steps: readonly Step[] = [
    { label: 'Empresa', state: 'current' },
    { label: 'Tu cuenta', state: 'pending' },
  ];
  protected readonly minTermHint = `Escribe al menos ${MIN_COMPANY_TERM_LENGTH} caracteres.`;

  protected readonly term = new FormControl('', { nonNullable: true });
  private readonly termValue = toSignal(this.term.valueChanges, { initialValue: '' });

  protected readonly catalog = rxResource({ stream: () => this.companies.list() });

  protected readonly searchable = computed(() => isSearchableTerm(this.termValue()));
  protected readonly results = computed(() =>
    filterCompanies(this.catalog.hasValue() ? this.catalog.value() : [], this.termValue()),
  );
  protected readonly resultsLabel = computed(() => {
    const total = this.results().length;
    return total === 1 ? '1 empresa encontrada' : `${total} empresas encontradas`;
  });

  ngOnInit(): void {
    this.term.setValue(this.q() ?? '');
  }

  /** Borra la búsqueda y deja el cursor en el campo. */
  protected clear(input: HTMLInputElement): void {
    this.term.setValue('');
    input.focus();
  }

  /** Guarda la empresa elegida y pasa al inicio de sesión. */
  protected select(company: Company): void {
    this.companies.select(company);
    void this.router.navigateByUrl(APP_PATHS.login);
  }
}
