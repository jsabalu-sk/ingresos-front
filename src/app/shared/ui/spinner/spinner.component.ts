import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-spinner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex', role: 'status', 'aria-label': 'Cargando' },
  templateUrl: './spinner.component.html',
})
export class SpinnerComponent {
  readonly size = input<'sm' | 'md' | 'lg'>('md');

  protected readonly classes = computed(
    () => ({ sm: 'size-4', md: 'size-6', lg: 'size-10' })[this.size()],
  );
}
