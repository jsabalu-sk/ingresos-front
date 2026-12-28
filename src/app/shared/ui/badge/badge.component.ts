import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IconComponent, IconName } from '../icon/icon.component';

export type BadgeColor = 'gray' | 'slate' | 'info' | 'primary' | 'success' | 'warning' | 'danger';

const COLORS: Record<BadgeColor, string> = {
  gray: 'bg-step-idle text-step-idle-ink',
  slate: 'bg-step-idle text-step-idle-ink',
  info: 'bg-info-soft text-info',
  primary: 'bg-primary-soft text-primary',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
};

const ICONS: Partial<Record<BadgeColor, IconName>> = {
  info: 'clock',
  success: 'check-circle',
  warning: 'clock',
  danger: 'alert-circle',
};

/** Etiqueta de estado: el color decide también el icono (gris: un punto; `primary`: solo texto). */
@Component({
  selector: 'app-badge',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'classes()' },
  templateUrl: './badge.component.html',
})
export class BadgeComponent {
  readonly color = input<BadgeColor>('gray');

  protected readonly icon = computed(() => ICONS[this.color()]);
  protected readonly dot = computed(() => this.color() === 'gray' || this.color() === 'slate');
  protected readonly classes = computed(
    () =>
      `inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs leading-[1.45] font-semibold ${COLORS[this.color()]}`,
  );
}
