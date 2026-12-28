import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
} from '@angular/core';

export const ICON_SIZES = {
  search: 20,
  'arrow-left': 20,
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
  info: 20,
  home: 20,
  clipboard: 20,
  checklist: 20,
  users: 20,
  'user-check': 20,
  inbox: 20,
  calendar: 20,
  key: 20,
  folder: 20,
  'file-text': 20,
  settings: 20,
  'id-card': 20,
  'check-circle': 20,
  'alert-circle': 20,
  plus: 20,
  check: 20,
  trash: 20,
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
  /** Pinta el icono con el color del texto en vez del propio del archivo. */
  readonly tinted = input(false, { transform: booleanAttribute });

  /** Tamaño en px; sin él, el propio del icono. */
  readonly size = input<number>();

  protected readonly pixels = computed(() => this.size() ?? ICON_SIZES[this.name()]);
  protected readonly src = computed(() => `icons/${this.name()}.svg`);
  protected readonly mask = computed(() => `url("${this.src()}") center / contain no-repeat`);
}
