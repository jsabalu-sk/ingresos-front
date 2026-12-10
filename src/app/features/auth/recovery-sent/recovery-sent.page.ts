import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { APP_PATHS } from '@core/config/app-paths';
import { CompanyService } from '@core/tenant/company.service';
import { ButtonComponent, FormHeadingComponent, IconComponent } from '@shared/ui';

/** Datos que la pantalla 04 envía a la 05 por el estado de navegación (no por la URL). */
export interface RecoverySentState {
  readonly email: string;
}

@Component({
  selector: 'app-recovery-sent-page',
  imports: [RouterLink, FormHeadingComponent, IconComponent, ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-1 flex-col gap-6' },
  templateUrl: './recovery-sent.page.html',
})
export class RecoverySentPage {
  private readonly router = inject(Router);
  private readonly company = inject(CompanyService).selected;

  protected readonly paths = APP_PATHS;
  protected readonly email = (history.state as Partial<RecoverySentState> | null)?.email ?? '';
  protected readonly retryState: RecoverySentState = { email: this.email };
  protected readonly description = computed(
    () =>
      `Si el correo está registrado en ${this.company()?.nombre ?? 'tu empresa'}, ` +
      'recibirás las instrucciones para recuperar tu cuenta.',
  );

  constructor() {
    if (!this.email) void this.router.navigateByUrl(APP_PATHS.recoverAccount);
  }
}
