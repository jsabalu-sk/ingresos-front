import { describe, expect, it } from 'vitest';
import { toRecoverPasswordDto, toResetPasswordDto } from './api-account-recovery.repository';

describe('cuerpos de recuperación de contraseña', () => {
  it('recover-password manda solo el correo, sin espacios', () => {
    expect(toRecoverPasswordDto({ email: ' ana@empresa.com ' })).toEqual({
      email: 'ana@empresa.com',
    });
  });

  it('reset-password manda token_id y la contraseña tal cual', () => {
    expect(toResetPasswordDto({ token: ' abc123 ', password: ' secreta ' })).toEqual({
      token_id: 'abc123',
      new_password: ' secreta ',
    });
  });
});
