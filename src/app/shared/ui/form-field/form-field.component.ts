import { ChangeDetectionStrategy, Component, booleanAttribute, input } from '@angular/core';
import { FieldLabelComponent } from '../field-label/field-label.component';

/** Campo con etiqueta sobre el borde, pista y error. */
@Component({
  selector: 'app-form-field',
  imports: [FieldLabelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-1.5' },
  templateUrl: './form-field.component.html',
})
export class FormFieldComponent {
  readonly label = input<string>();
  readonly for = input<string>();
  readonly hint = input<string>();
  readonly error = input<string | null>();
  /** Etiqueta encima del campo, en vez de sobre su borde. */
  readonly labelAbove = input(false, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
}
