import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { APP_PATHS } from '@core/config/app-paths';
import { ButtonComponent, EmptyStateComponent } from '@shared/ui';
import { EntryTrayState } from '../../data/entry-tray-state';

/** Panel cuando la solicitud no existe o no se pudo cargar. */
@Component({
  selector: 'app-entry-tray-error',
  imports: [RouterLink, ButtonComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'panel block p-5 sm:p-7' },
  templateUrl: './entry-tray-error.component.html',
})
export class EntryTrayErrorComponent {
  readonly state = input.required<EntryTrayState>();
  protected readonly paths = APP_PATHS;
}
