import { sameKey, toCreatePushSubscriptionDto, toKeyBytes, toPublicKey } from './push-mappers';

describe('push-mappers', () => {
  it('envía solo los campos del contrato', () => {
    const json = { endpoint: 'https://push/1', expirationTime: null, keys: { p256dh: 'p', auth: 'a' } };
    expect(toCreatePushSubscriptionDto(json, 'UA')).toEqual({
      endpoint: 'https://push/1',
      keys: { p256dh: 'p', auth: 'a' },
      user_agent: 'UA',
    });
  });

  it('lee la clave pública o devuelve vacío', () => {
    expect(toPublicKey({ publicKey: 'abc' })).toBe('abc');
    expect(toPublicKey(null)).toBe('');
  });

  it('convierte la clave base64url sin relleno a bytes', () => {
    expect([...toKeyBytes('-_8')]).toEqual([251, 255]);
  });

  it('compara la clave de la suscripción con la del backend', () => {
    const key = toKeyBytes('-_8');
    expect(sameKey(toKeyBytes('-_8').buffer, key)).toBe(true);
    expect(sameKey(toKeyBytes('AAA').buffer, key)).toBe(false);
    expect(sameKey(null, key)).toBe(false);
  });
});
