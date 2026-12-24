import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export const ICON_SIZES = {
  search: 20,
  'arrow-right': 20,
  'arrow-right-inverse': 20,
  lock: 20,
  building: 20,
  user: 20,
  eye: 20,
  mail: 20,
  'mail-large': 28,
  'check-large': 28,
  bell: 22,
  upload: 26,
  radio: 16,
  'chevron-down': 16,
  qr: 24,
  'file-plus': 20,
  clock: 20,
  'shield-check': 20,
  help: 18,
  close: 20,
} as const;

export type IconName = keyof typeof ICON_SIZES;

@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex shrink-0', 'aria-hidden': 'true' },
  templateUrl: './icon.component.html',
})
export class IconComponent {
  readonly name = input.required<IconName>();

  protected readonly size = computed(() => ICON_SIZES[this.name()]);
  protected readonly src = computed(() => `icons/${this.name()}.svg`);
}
