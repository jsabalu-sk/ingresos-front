import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input } from '@angular/core';

/**
 * Etiqueta sobre el borde superior izquierdo de un campo (app-form-field, app-select con `label`). Va dentro de un
 * contenedor `group relative` que tenga el campo. El fondo empieza 4 px sobre el borde: tapa el borde y el anillo de
 * foco sin cubrir lo que hay detrás del texto; con el campo deshabilitado toma su gris.
 */
@Component({
  selector: 'app-field-label',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'pointer-events-none absolute -top-2 left-3 z-10 flex max-w-[calc(100%-1.5rem)]' },
  templateUrl: './field-label.component.html',
})
export class FieldLabelComponent {
  /** Id del campo al que pertenece. */
  readonly for = input<string>();
  readonly required = input(false, { transform: booleanAttribute });
  readonly invalid = input(false, { transform: booleanAttribute });

  protected readonly classes = computed(() =>
    [
      'block truncate px-1 text-[11px] leading-4 font-medium',
      'bg-[linear-gradient(to_bottom,transparent_25%,white_25%)]',
      'group-has-disabled:bg-[linear-gradient(to_bottom,transparent_25%,var(--color-field-disabled)_25%)]',
      this.invalid() ? 'text-red-600' : 'text-ink-muted group-focus-within:text-primary',
    ].join(' '),
  );
}
