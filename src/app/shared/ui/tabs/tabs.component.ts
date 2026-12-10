import { ChangeDetectionStrategy, Component, booleanAttribute, input, model } from '@angular/core';

export interface TabItem<T extends string = string> {
  readonly value: T;
  readonly label: string;
  readonly disabled?: boolean;
}

/** Pestañas tipo botón (perfil de bandeja, secciones de un detalle). */
@Component({
  selector: 'app-tabs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-wrap gap-2 sm:gap-3', role: 'tablist', '[attr.aria-label]': 'label()' },
  templateUrl: './tabs.component.html',
})
export class TabsComponent<T extends string = string> {
  readonly items = input.required<readonly TabItem<T>[]>();
  readonly value = model.required<T>();
  /** Nombre del grupo para lectores de pantalla. */
  readonly label = input('');
  /** Ancho mínimo por pestaña (secciones de un detalle). */
  readonly wide = input(false, { transform: booleanAttribute });

  protected select(item: TabItem<T>): void {
    if (!item.disabled) this.value.set(item.value);
  }
}
