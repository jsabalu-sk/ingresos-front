import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { PERSON_DOCUMENT_TYPES, Person, documentRule } from '@core/people';
import { FormFieldComponent, SelectComponent } from '@shared/ui';
import { controlError } from '../form-errors';
import { PersonForm } from './person-form';

/** Campos de una persona (documento, nombres y apellidos) sobre un formulario de `personFormGroup`. */
@Component({
  selector: 'app-person-fields',
  imports: [ReactiveFormsModule, FormFieldComponent, SelectComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './person-fields.component.html',
})
export class PersonFieldsComponent {
  readonly group = input.required<FormGroup<PersonForm>>();
  /** Muestra los errores aunque el campo no se haya tocado. */
  readonly submitted = input(false);
  /** `grid`: en columnas (páginas); `stacked`: uno debajo de otro (modales). */
  readonly layout = input<'grid' | 'stacked'>('grid');
  /** Prefijo de los ids para que no choquen si hay dos formularios en la pantalla. */
  readonly idPrefix = input('persona');

  protected readonly documentTypes = PERSON_DOCUMENT_TYPES;

  /** En `grid`: 2 filas de 3 (documento + campo proyectado; nombres); en `stacked`: una sola columna. */
  protected readonly layoutClass = computed(() =>
    this.layout() === 'grid'
      ? { outer: 'grid gap-6 sm:grid-cols-3', names: 'grid gap-6 sm:col-span-3 sm:grid-cols-3' }
      : { outer: 'grid gap-5', names: 'grid gap-5' },
  );

  /** Regla del tipo elegido: ayuda, largo máximo y teclado. */
  protected rule() {
    return documentRule(this.documentTypes, this.group().controls.tipoDocumento.value);
  }

  protected id(field: keyof Person): string {
    return `${this.idPrefix()}-${field}`;
  }

  protected error(field: keyof Person): string | null {
    return controlError(this.group().controls[field], this.submitted());
  }
}
