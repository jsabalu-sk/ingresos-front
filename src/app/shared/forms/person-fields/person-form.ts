import { FormControl, FormGroup, NonNullableFormBuilder, Validators } from '@angular/forms';
import { PERSON_DOCUMENT_TYPES, Person } from '@core/people';
import { documentNumber, minTrimmedLength, revalidateOn } from '../validators';

export type PersonForm = { [K in keyof Person]: FormControl<string> };

/** Formulario de una persona con las mismas reglas en todo el sistema. */
export function personFormGroup(fb: NonNullableFormBuilder): FormGroup<PersonForm> {
  const group = fb.group({
    tipoDocumento: [PERSON_DOCUMENT_TYPES[0].value, Validators.required],
    numeroDocumento: ['', [Validators.required, documentNumber(PERSON_DOCUMENT_TYPES)]],
    nombre: ['', [Validators.required, minTrimmedLength(2)]],
    apellidoPaterno: ['', [Validators.required, minTrimmedLength(2)]],
    apellidoMaterno: ['', [Validators.required, minTrimmedLength(2)]],
  });
  revalidateOn(group.controls.tipoDocumento, group.controls.numeroDocumento);
  return group;
}
