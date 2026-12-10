import { FormControl, Validators } from '@angular/forms';
import { controlError } from './form-errors';

describe('controlError', () => {
  it('no muestra error si el control no fue tocado ni enviado', () => {
    expect(controlError(new FormControl('', Validators.required))).toBeNull();
  });

  it('muestra el error tras enviar el formulario', () => {
    expect(controlError(new FormControl('', Validators.required), true)).toBe(
      'Este campo es obligatorio.',
    );
  });

  it('incluye parámetros del validador', () => {
    const control = new FormControl('ab', Validators.minLength(5));
    control.markAsTouched();
    expect(controlError(control)).toBe('Debe tener al menos 5 caracteres.');
  });
});
