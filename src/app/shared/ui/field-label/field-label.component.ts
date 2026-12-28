import { ChangeDetectionStrategy, Component, booleanAttribute, input } from '@angular/core';

/** Etiqueta encima de un campo (app-form-field, app-select con `label`). */
@Component({
  selector: 'app-field-label',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  templateUrl: './field-label.component.html',
})
export class FieldLabelComponent {
  /** Id del campo al que pertenece. */
  readonly for = input<string>();
  readonly required = input(false, { transform: booleanAttribute });
}
