import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { FieldLabelComponent, IconComponent, SelectOption } from '@shared/ui';

/** Select para elegir varios valores: cada elegido sale de la lista y queda debajo como etiqueta con ✕. */
@Component({
  selector: 'app-multi-select',
  imports: [FieldLabelComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex min-w-0 flex-col gap-2' },
  templateUrl: './multi-select.component.html',
})
export class MultiSelectComponent {
  readonly inputId = input.required<string>();
  readonly label = input.required<string>();
  readonly options = input.required<readonly SelectOption[]>();
  readonly value = model<readonly string[]>([]);
  readonly hint = input<string>();
  /** Texto del select sin nada elegido (ej. "Cualquier sede"). */
  readonly placeholder = input('Seleccionar');
  /** Texto cuando no hay opciones. */
  readonly emptyText = input('Sin opciones');

  protected readonly selected = computed(() =>
    this.options().filter((o) => this.value().includes(o.value)),
  );
  protected readonly available = computed(() =>
    this.options().filter((o) => !this.value().includes(o.value)),
  );
  protected readonly prompt = computed(() => {
    if (!this.options().length) return this.emptyText();
    if (!this.available().length) return 'Ya elegiste todas las opciones';
    return this.value().length ? 'Agregar otra opción' : this.placeholder();
  });

  /** Agrega lo elegido y deja el select listo para la siguiente opción. */
  protected add(select: HTMLSelectElement): void {
    const option = select.value;
    select.value = '';
    if (option) this.value.update((value) => [...value, option]);
  }

  protected remove(option: string): void {
    this.value.update((value) => value.filter((v) => v !== option));
  }
}
