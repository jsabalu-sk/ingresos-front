import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IconComponent, IconName } from '../icon/icon.component';

export type AlertTone = 'info' | 'warning' | 'danger';

const TONES: Record<AlertTone, { readonly icon: IconName; readonly classes: string }> = {
  info: { icon: 'info', classes: 'border-info/20 bg-info-soft text-info' },
  warning: { icon: 'alert-circle', classes: 'border-warning/25 bg-warning-soft text-warning' },
  danger: { icon: 'alert-circle', classes: 'border-danger/25 bg-danger-soft text-danger' },
};

/** Aviso dentro de una página o un modal: información, advertencia o error, con acciones opcionales. */
@Component({
  selector: 'app-alert',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'classes()', '[attr.role]': "tone() === 'danger' ? 'alert' : 'note'" },
  templateUrl: './alert.component.html',
})
export class AlertComponent {
  readonly tone = input<AlertTone>('info');

  protected readonly icon = computed(() => TONES[this.tone()].icon);
  protected readonly classes = computed(
    () =>
      `flex items-center gap-3 rounded-[10px] border px-4 py-3 text-[13px] leading-[1.45] font-medium ${TONES[this.tone()].classes}`,
  );
}
