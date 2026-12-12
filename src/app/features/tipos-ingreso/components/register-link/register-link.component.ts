import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { APP_PATHS } from '@core/config/app-paths';
import { IconComponent } from '@shared/ui';

/** Aviso de que al tipo le falta registrar algo, con flecha a su pantalla Editar. */
@Component({
  selector: 'app-register-link',
  imports: [RouterLink, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  templateUrl: './register-link.component.html',
})
export class RegisterLinkComponent {
  /** `type_entry` del tipo a editar. */
  readonly tipo = input.required<string>();
  /** Qué falta (ej. "motivos"). */
  readonly missing = input.required<string>();

  protected readonly path = computed(() => [APP_PATHS.settingsRequestTypes, this.tipo()]);
}
