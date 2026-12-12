import { describe, expect, it } from 'vitest';
import { toApproverUserOptions } from './approver-user-mappers';

describe('toApproverUserOptions', () => {
  const user = { usuario_id: 'u-1', usuario_nombre: 'gestor1', usuario_email: 'g@x.com' };

  it('lee la lista en la raíz', () => {
    expect(toApproverUserOptions([user])).toEqual([
      { id: 'u-1', nombre: 'gestor1', email: 'g@x.com' },
    ]);
  });

  it('lee la lista dentro de una propiedad (p. ej. approvers)', () => {
    expect(toApproverUserOptions({ approvers: [user] })).toHaveLength(1);
  });

  it('descarta usuarios sin id y repetidos', () => {
    expect(toApproverUserOptions([user, user, { usuario_nombre: 'sin id' }])).toHaveLength(1);
  });

  it('devuelve vacío si la respuesta no trae lista', () => {
    expect(toApproverUserOptions({ message: 'ok' })).toEqual([]);
    expect(toApproverUserOptions(null)).toEqual([]);
  });
});
