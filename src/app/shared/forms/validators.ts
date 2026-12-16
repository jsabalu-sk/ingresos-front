import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { DocumentTypeRule, documentRule } from '@core/people';

/** Exige un mínimo de caracteres sin contar los espacios al inicio y al final. */
export function minTrimmedLength(min: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const length = String(control.value ?? '').trim().length;
    return length >= min ? null : { minlength: { requiredLength: min, actualLength: length } };
  };
}

/**
 * Número de documento según el tipo elegido en el control hermano `typeControl` (ej. DNI: 8 dígitos).
 * Vacío no da error (para eso está `required`). Hay que revalidar al cambiar el tipo: `revalidateOn()`.
 */
export function documentNumber(
  rules: readonly DocumentTypeRule[],
  typeControl = 'tipoDocumento',
): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = String(control.value ?? '').trim();
    if (!value) return null;
    const rule = documentRule(rules, control.parent?.get(typeControl)?.value);
    return !rule || rule.pattern.test(value) ? null : { message: `${rule.label}: ${rule.hint}.` };
  };
}

/** Vuelve a validar `target` cada vez que cambia `source` (ej. el número al cambiar el tipo). */
export function revalidateOn(source: AbstractControl, target: AbstractControl): void {
  source.valueChanges.subscribe(() => target.updateValueAndValidity());
}

/** El fin no puede ser anterior al inicio (yyyy-MM-dd, se comparan como texto; mismo día permitido). */
export const dateRangeValidator: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const inicio = group.get('inicio')?.value as string;
  const fin = group.get('fin')?.value as string;
  if (!inicio || !fin) return null;
  return fin >= inicio ? null : { dateRange: true };
};
