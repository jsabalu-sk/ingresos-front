import { AbstractControl, ValidationErrors } from '@angular/forms';

type ErrorMessageFn = (error: unknown) => string;

export const VALIDATION_MESSAGES: Readonly<Record<string, ErrorMessageFn>> = {
  required: () => 'Este campo es obligatorio.',
  email: () => 'Ingresa un correo válido.',
  minlength: (e) =>
    `Debe tener al menos ${(e as { requiredLength: number }).requiredLength} caracteres.`,
  maxlength: (e) =>
    `Debe tener como máximo ${(e as { requiredLength: number }).requiredLength} caracteres.`,
  min: (e) => `El valor mínimo es ${(e as { min: number }).min}.`,
  max: (e) => `El valor máximo es ${(e as { max: number }).max}.`,
  pattern: () => 'El formato no es válido.',
  server: (e) => String(e),
  message: (e) => String(e),
};

/** Mensaje del error `dateRange` (dateRangeValidator), que está en el grupo y se muestra en el campo fin. */
export const DATE_RANGE_MESSAGE = 'La fecha de fin no puede ser anterior a la de inicio.';

function firstMessage(errors: ValidationErrors): string {
  const [key, value] = Object.entries(errors)[0];
  return VALIDATION_MESSAGES[key]?.(value) ?? 'Valor inválido.';
}

/** Devuelve el mensaje de error de un campo, o null si no debe mostrarse. */
export function controlError(control: AbstractControl | null, submitted = false): string | null {
  if (!control?.errors || !(control.touched || submitted)) return null;
  return firstMessage(control.errors);
}
