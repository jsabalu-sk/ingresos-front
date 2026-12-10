import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Barra de avance de 0 a 100. */
@Component({
  selector: 'app-progress-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block overflow-hidden rounded-full bg-surface-soft',
    '[class]': "size() === 'sm' ? 'h-1.5' : 'h-2'",
    role: 'progressbar',
    'aria-valuemin': '0',
    'aria-valuemax': '100',
    '[attr.aria-valuenow]': 'percent()',
    '[attr.aria-label]': 'label() || null',
  },
  templateUrl: './progress-bar.component.html',
})
export class ProgressBarComponent {
  readonly value = input(0);
  readonly label = input('');
  readonly size = input<'sm' | 'md'>('md');

  protected readonly percent = computed(() => Math.min(100, Math.max(0, Math.round(this.value()))));
}
