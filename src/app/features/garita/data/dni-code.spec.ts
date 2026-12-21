import { describe, expect, it } from 'vitest';
import { dniFromCode, isTrustedFormat, maskCode } from './dni-code';

describe('dniFromCode', () => {
  it.each([
    ['70000001', '70000001'],
    [' 00123456 ', '00123456'],
    ['70000001-9', '70000001'],
    ['700000019', '70000001'],
    ['70000001|TORRES|ANA', '70000001'],
    ['I<PER70000001<9<<<<<<<<<<<<<<<', '70000001'],
    ['{"dni":"70000001"}', '70000001'],
    ['https://ejemplo.pe/verificar?dni=70000001&v=3', '70000001'],
  ])('lee el número de %s', (code, dni) => {
    expect(dniFromCode(code)).toBe(dni);
  });

  it.each([
    '',
    '7000001',
    '20123456789',
    'https://ejemplo.pe/v/70000001',
    'TORRES 19850312 20301231',
    'dni=700000012',
  ])('descarta "%s": no es seguro que sea un DNI', (code) => {
    expect(dniFromCode(code)).toBeNull();
  });
});

describe('maskCode', () => {
  it('conserva la forma sin números ni nombres', () => {
    expect(maskCode('70000001|TORRES|Ana')).toBe('00000000|AAAAAA|Aaa');
    expect(maskCode('https://x.pe/?dni=70000001')).toBe('https://a.aa/?dni=00000000');
  });
});

it('isTrustedFormat acepta los nombres de zxing y del navegador, no los de productos', () => {
  expect(
    ['Code39', 'Code39Std', 'code_39', 'QRCode', 'qr_code', 'pdf417'].every(isTrustedFormat),
  ).toBe(true);
  expect(['EAN8', 'ean_8', 'ITF', 'itf'].some(isTrustedFormat)).toBe(false);
});
