import { ChangeDetectionStrategy, Component, booleanAttribute, input } from '@angular/core';

@Component({
  selector: 'app-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block rounded-xl border border-slate-200 bg-white shadow-sm' },
  templateUrl: './card.component.html',
})
export class CardComponent {
  readonly title = input<string>();
  readonly subtitle = input<string>();
  readonly padded = input(true, { transform: booleanAttribute });
}
