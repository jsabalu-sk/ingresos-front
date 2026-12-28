import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MODAL_TEXTS } from '@core/config/modal-texts';
import { ToastService } from '@core/services/toast.service';
import { CompanyService } from '@core/tenant/company.service';
import {
  ButtonComponent,
  CardComponent,
  EmptyStateComponent,
  IconComponent,
  PageTitleComponent,
  SkeletonComponent,
} from '@shared/ui';
import { CompanyFormModalComponent } from '../../components/company-form-modal/company-form-modal.component';

/** P-08 · Empresas de la plataforma (súper admin): lista y alta. */
@Component({
  selector: 'app-companies-page',
  imports: [
    PageTitleComponent,
    ButtonComponent,
    CardComponent,
    EmptyStateComponent,
    IconComponent,
    SkeletonComponent,
    CompanyFormModalComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-5' },
  templateUrl: './companies.page.html',
})
export class CompaniesPage {
  private readonly companies = inject(CompanyService);
  private readonly toast = inject(ToastService);

  protected readonly catalog = rxResource({ stream: () => this.companies.list() });
  protected readonly items = computed(() => this.catalog.value() ?? []);

  protected readonly formOpen = signal(false);

  protected onSaved(): void {
    this.toast.success(MODAL_TEXTS.newCompany.success);
    this.catalog.reload();
  }
}
