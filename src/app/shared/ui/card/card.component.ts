import { ChangeDetectionStrategy, Component, booleanAttribute, input } from '@angular/core';

/** Tarjeta del portal: título con línea, contenido y pie. `card-actions` va en el título y `card-footer` en el pie. */
@Component({
  selector: 'app-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'panel block', role: 'region', '[attr.aria-label]': 'title() || null' },
  templateUrl: './card.component.html',
})
export class CardComponent {
  readonly title = input<string>();
  readonly subtitle = input<string>();
  /** Sin línea bajo el título (listas y tablas). */
  readonly flat = input(false, { transform: booleanAttribute });
}
