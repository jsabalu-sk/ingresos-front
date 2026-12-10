import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-coming-soon-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './coming-soon.page.html',
})
export class ComingSoonPage {
  /** Título de la opción del menú (viene de `data.heading` de la ruta). */
  readonly heading = input('');
}
