import { describe, expect, it } from 'vitest';
import { toEntryExtension } from '../data/entry-extension-mappers';
import { canRequestExtension, extensionStatusView } from './entry-extension.model';

const pending = toEntryExtension({ id: 1, status: 'PENDING' });
const approved = toEntryExtension({ id: 2, status: 'APPROVED' });

describe('canRequestExtension', () => {
  it('permite pedir si no hay otra pendiente, también aprobada o vencida', () => {
    expect(canRequestExtension('APPROVED', [approved])).toBe(true);
    expect(canRequestExtension('EXPIRED', [])).toBe(true);
  });

  it('no permite con una pendiente o si la solicitud fue rechazada', () => {
    expect(canRequestExtension('APPROVED', [approved, pending])).toBe(false);
    expect(canRequestExtension('rejected', [])).toBe(false);
  });
});

describe('extensionStatusView', () => {
  it('traduce los estados y deja el desconocido tal cual', () => {
    expect(extensionStatusView('pending').label).toBe('Pendiente');
    expect(extensionStatusView('OTRO')).toEqual({ label: 'OTRO', color: 'slate' });
  });
});
