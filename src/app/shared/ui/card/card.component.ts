import { ChangeDetectionStrategy, Component, booleanAttribute, input } from '@angular/core';

@Component({
  selector: 'app-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'card block' },
  templateUrl: './card.component.html',
})
export class CardComponent {
  readonly title = input<string>();
  readonly subtitle = input<string>();
  readonly padded = input(true, { transform: booleanAttribute });
}
