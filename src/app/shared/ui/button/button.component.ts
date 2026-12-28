import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
} from '@angular/core';
import { SpinnerComponent } from '../spinner/spinner.component';

export type ButtonVariant =
  'primary' | 'plain' | 'ghost' | 'danger' | 'danger-plain' | 'danger-ghost';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'action';

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-linear-to-r from-primary to-accent text-primary-contrast shadow-[0_5px_26px_rgb(16_57_78/0.05)] hover:brightness-95',
  plain: 'border border-field-border bg-white text-link hover:bg-surface-soft',
  ghost: 'text-link hover:bg-surface-soft',
  danger: 'bg-danger text-white hover:brightness-95',
  'danger-plain': 'border border-field-border bg-white text-danger hover:bg-danger-soft',
  'danger-ghost': 'text-danger hover:bg-danger-soft',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-9 gap-1.5 rounded-lg px-3 text-xs font-semibold whitespace-nowrap',
  md: 'h-11 gap-2 rounded-[11px] px-4 text-sm font-semibold',
  lg: 'h-13 gap-3 rounded-lg px-5 text-sm leading-[1.45] font-semibold',
  action:
    'h-12 gap-2 rounded-[11px] px-4 text-[13px] leading-[1.45] font-semibold whitespace-nowrap',
};

@Component({
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'button[appButton], a[appButton]',
  imports: [SpinnerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
    '[attr.disabled]': 'disabled() || loading() ? "" : null',
    '[attr.aria-busy]': 'loading()',
  },
  templateUrl: './button.component.html',
})
export class ButtonComponent {
  readonly variant = input<ButtonVariant>('primary');
  readonly size = input<ButtonSize>('md');
  readonly loading = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly block = input(false, { transform: booleanAttribute });

  protected readonly classes = computed(() =>
    [
      'inline-flex items-center justify-center transition-colors',
      'disabled:cursor-not-allowed disabled:opacity-60 hover:no-underline',
      VARIANTS[this.variant()],
      SIZES[this.size()],
      this.block() ? 'w-full' : '',
    ].join(' '),
  );
}
