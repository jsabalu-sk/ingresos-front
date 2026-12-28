import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  model,
} from '@angular/core';
import { IconComponent, IconName } from '../icon/icon.component';

export interface TabItem<T extends string = string> {
  readonly value: T;
  readonly label: string;
  readonly icon?: IconName;
  readonly disabled?: boolean;
}

export type TabsVariant = 'button' | 'segmented' | 'underline';

const STYLES: Record<
  TabsVariant,
  { readonly host: string; readonly item: string; readonly active: string; readonly idle: string }
> = {
  button: {
    host: 'flex flex-wrap gap-2 sm:gap-3',
    item: 'h-10 rounded-[9px] border px-4',
    active: 'border-primary bg-primary font-semibold text-white',
    idle: 'border-divider bg-white text-ink-muted hover:bg-surface-soft',
  },
  segmented: {
    host: 'flex self-start rounded-[11px] border border-divider bg-table-head p-1',
    item: 'h-10 rounded-lg px-5',
    active: 'bg-primary font-semibold text-white',
    idle: 'font-semibold text-link hover:bg-white/60',
  },
  underline: {
    host: 'flex overflow-x-auto border-b border-divider',
    item: 'h-12 shrink-0 border-b-2 px-5 whitespace-nowrap',
    active: 'border-accent font-semibold text-link',
    idle: 'border-transparent text-ink-muted hover:text-ink',
  },
};

/** Pestañas: botones (perfiles), `segmented` (elegir entre dos modos) o `underline` (dentro de una tarjeta). */
@Component({
  selector: 'app-tabs',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'style().host', role: 'tablist', '[attr.aria-label]': 'label()' },
  templateUrl: './tabs.component.html',
})
export class TabsComponent<T extends string = string> {
  readonly items = input.required<readonly TabItem<T>[]>();
  readonly value = model.required<T>();
  readonly variant = input<TabsVariant>('button');
  /** Nombre del grupo para lectores de pantalla. */
  readonly label = input('');
  /** Ancho mínimo por pestaña (secciones de un detalle). */
  readonly wide = input(false, { transform: booleanAttribute });

  protected readonly style = computed(() => STYLES[this.variant()]);

  protected itemClass(item: TabItem<T>): string {
    const style = this.style();
    return [
      'inline-flex items-center justify-center gap-2 text-[13px] font-medium transition-colors',
      'disabled:cursor-not-allowed disabled:opacity-60',
      style.item,
      this.value() === item.value ? style.active : style.idle,
      this.wide() ? 'min-w-32' : '',
    ].join(' ');
  }

  protected select(item: TabItem<T>): void {
    if (!item.disabled) this.value.set(item.value);
  }
}
