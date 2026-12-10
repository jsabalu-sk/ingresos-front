import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type BadgeColor = 'gray' | 'slate' | 'info' | 'primary' | 'success' | 'warning' | 'danger';

const COLORS: Record<BadgeColor, string> = {
  gray: 'bg-slate-100 text-slate-700',
  slate: 'bg-surface-soft text-step-idle-ink',
  info: 'bg-blue-100 text-blue-700',
  primary: 'bg-primary-soft text-primary',
  success: 'bg-green-100 text-green-700',
  warning: 'bg-amber-100 text-amber-700',
  danger: 'bg-red-100 text-red-700',
};

@Component({
  selector: 'app-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'classes()' },
  templateUrl: './badge.component.html',
})
export class BadgeComponent {
  readonly color = input<BadgeColor>('gray');

  protected readonly classes = computed(
    () =>
      `inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${COLORS[this.color()]}`,
  );
}
