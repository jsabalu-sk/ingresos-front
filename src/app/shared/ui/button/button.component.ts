import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
} from '@angular/core';
import { SpinnerComponent } from '../spinner/spinner.component';

export type ButtonVariant =
  'primary' | 'accent' | 'plain' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'action';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-primary-contrast hover:bg-primary-hover',
  accent:
    'bg-linear-to-r from-accent-from to-accent-to text-white shadow-[0_5px_26px_rgb(16_57_78/0.05)] hover:brightness-95',
  plain: 'bg-white text-black shadow-[0_1px_1px_0_rgba(88,87,87,0.31)] hover:bg-surface-soft',
  secondary: 'bg-slate-800 text-white hover:bg-slate-700',
  outline: 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50',
  ghost: 'text-slate-700 hover:bg-slate-100',
  danger: 'bg-red-600 text-white hover:bg-red-700',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 gap-2 rounded-lg px-3 text-xs font-medium',
  md: 'h-10 gap-2 rounded-lg px-4 text-sm font-medium',
  lg: 'h-13 gap-3 rounded-lg px-5 text-sm leading-[1.45] font-semibold',
  action:
    'h-13 gap-2 rounded-[10px] px-[15px] text-[13px] leading-[1.45] font-semibold whitespace-nowrap',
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
