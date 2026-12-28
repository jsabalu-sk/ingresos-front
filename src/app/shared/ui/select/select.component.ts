import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  forwardRef,
  input,
  model,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { FieldLabelComponent } from '../field-label/field-label.component';
import { IconComponent, IconName } from '../icon/icon.component';

export interface SelectOption {
  readonly value: string;
  readonly label: string;
  readonly disabled?: boolean;
}

/** Convierte una lista cualquiera en opciones del select (los valores van como texto, igual que en un `<select>`). */
export function toSelectOptions<T>(
  items: readonly T[],
  value: (item: T) => string | number,
  label: (item: T) => string,
): readonly SelectOption[] {
  return items.map((item) => ({ value: String(value(item)), label: label(item) }));
}

let nextId = 0;

/**
 * Select del portal. Funciona con formularios reactivos (`formControlName`) o con `[(value)]`.
 * Con `label`, el texto va encima; sin él, solo el select (la etiqueta la pone
 * `app-form-field` con `for` = `inputId`, o `ariaLabel`).
 */
@Component({
  selector: 'app-select',
  imports: [FieldLabelComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SelectComponent), multi: true },
  ],
  templateUrl: './select.component.html',
})
export class SelectComponent implements ControlValueAccessor {
  readonly options = input.required<readonly SelectOption[]>();
  readonly value = model('');
  /** Texto encima del select. Si no se pasa, no se muestra. */
  readonly label = input<string>();
  /** Nombre para lectores de pantalla cuando no hay etiqueta. */
  readonly ariaLabel = input<string>();
  /** Id del `<select>` (para `app-form-field for`). */
  readonly inputId = input<string>();
  /** Opción vacía y deshabilitada que se ve mientras no hay valor (ej. "Seleccionar"). */
  readonly placeholder = input<string>();
  /** Icono a la izquierda del valor. */
  readonly icon = input<IconName>();
  readonly invalid = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  /** `sm`: 36 px y texto pequeño (paginador). */
  readonly size = input<'md' | 'sm'>('md');

  private readonly autoId = `app-select-${nextId++}`;
  private readonly disabledByForm = signal(false);
  protected readonly id = computed(() => this.inputId() ?? this.autoId);
  protected readonly isDisabled = computed(() => this.disabled() || this.disabledByForm());
  /** `field-control` (borde, foco, error) + sin flecha nativa y espacio para la propia. */
  protected readonly classes = computed(() =>
    this.size() === 'sm'
      ? 'field-control cursor-pointer appearance-none h-9! pl-2.5! pr-8 text-xs!'
      : `field-control cursor-pointer appearance-none pr-10 ${this.icon() ? 'pl-10!' : ''}`,
  );
  protected readonly arrowClasses = computed(
    () =>
      `pointer-events-none absolute top-1/2 flex -translate-y-1/2 ${this.size() === 'sm' ? 'right-2' : 'right-3.5'}`,
  );

  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(value: unknown): void {
    this.value.set(value === null || value === undefined ? '' : String(value));
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabledByForm.set(disabled);
  }

  protected change(value: string): void {
    this.value.set(value);
    this.onChange(value);
  }

  protected blur(): void {
    this.onTouched();
  }
}
