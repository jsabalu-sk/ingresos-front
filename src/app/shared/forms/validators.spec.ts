import { FormControl, FormGroup } from '@angular/forms';
import { PERSON_DOCUMENT_TYPES } from '@core/people';
import { documentNumber, minTrimmedLength, revalidateOn } from './validators';

describe('minTrimmedLength', () => {
  const validate = (value: string) => minTrimmedLength(3)(new FormControl(value));

  it('acepta valores con el mínimo de caracteres', () => {
    expect(validate('abc')).toBeNull();
  });

  it('no cuenta los espacios al inicio y al final', () => {
    expect(validate('  ab  ')).toEqual({ minlength: { requiredLength: 3, actualLength: 2 } });
  });

  it('rechaza el valor vacío', () => {
    expect(validate('')).not.toBeNull();
  });
});

describe('documentNumber (persona)', () => {
  const form = () => {
    const group = new FormGroup({
      tipoDocumento: new FormControl('DNI'),
      numeroDocumento: new FormControl('', documentNumber(PERSON_DOCUMENT_TYPES)),
    });
    revalidateOn(group.controls.tipoDocumento, group.controls.numeroDocumento);
    return group;
  };
  const isValid = (tipo: string, numero: string) => {
    const group = form();
    group.setValue({ tipoDocumento: tipo, numeroDocumento: numero });
    return group.controls.numeroDocumento.valid;
  };

  it('DNI: exactamente 8 dígitos', () => {
    expect(isValid('DNI', '12345678')).toBe(true);
    expect(isValid('DNI', '1234567')).toBe(false);
    expect(isValid('DNI', '123456789')).toBe(false);
    expect(isValid('DNI', '1234567A')).toBe(false);
  });

  it('Carnet de extranjería: hasta 12 letras o dígitos', () => {
    expect(isValid('CE', 'A1')).toBe(true);
    expect(isValid('CE', 'ABC123456789')).toBe(true);
    expect(isValid('CE', 'ABC1234567890')).toBe(false);
    expect(isValid('CE', 'AB-12')).toBe(false);
  });

  it('Pasaporte: 9 a 12 letras o dígitos', () => {
    expect(isValid('Pasaporte', 'AB1234567')).toBe(true);
    expect(isValid('Pasaporte', 'AB1234567890')).toBe(true);
    expect(isValid('Pasaporte', 'AB123456')).toBe(false);
    expect(isValid('Pasaporte', 'AB12345678901')).toBe(false);
  });

  it('vuelve a validar el número al cambiar el tipo, con un mensaje del formato', () => {
    const group = form();
    group.controls.numeroDocumento.setValue('AB1234567');
    expect(group.controls.numeroDocumento.errors).toEqual({ message: 'DNI: 8 dígitos.' });
    group.controls.tipoDocumento.setValue('Pasaporte');
    expect(group.controls.numeroDocumento.valid).toBe(true);
  });
});
