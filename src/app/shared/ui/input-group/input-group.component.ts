import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
} from '@angular/core';
import { IconComponent, IconName } from '../icon/icon.component';

@Component({
  selector: 'app-input-group',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'classes()' },
  templateUrl: './input-group.component.html',
})
export class InputGroupComponent {
  readonly icon = input<IconName>();
  readonly invalid = input(false, { transform: booleanAttribute });

  protected readonly classes = computed(() =>
    [
      'flex h-13 items-center gap-3 rounded-[10px] border bg-white px-4 transition-colors',
      'focus-within:ring-2',
      // Input proyectado: ocupa el resto, sin borde propio (el borde es el del grupo).
      '[&_input]:min-w-0 [&_input]:flex-1 [&_input]:bg-transparent [&_input]:text-sm [&_input]:leading-[1.45]',
      '[&_input]:text-ink [&_input]:outline-none [&_input]:placeholder:text-placeholder',
      this.invalid()
        ? 'border-red-500 focus-within:ring-red-500/20'
        : 'border-field-border focus-within:border-primary focus-within:ring-primary/20',
    ].join(' '),
  );
}
