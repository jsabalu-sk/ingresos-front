import { describe, expect, it } from 'vitest';
import { EntryApprover, canChangeApprover } from './entry-admin.model';

const approver = (estado: string): EntryApprover => ({
  id: 't1',
  perfil: 'user_gestor',
  usuarioId: 'u1',
  nombre: 'Ana',
  email: 'a@x.pe',
  estado,
  tipo: 'approver',
});

describe('canChangeApprover', () => {
  it('permite el cambio mientras la etapa no se decide', () => {
    expect(canChangeApprover('PENDING', approver('PENDING'))).toBe(true);
    expect(canChangeApprover('OBSERVED', approver('OBSERVED'))).toBe(true);
  });

  it('no permite cambiar una etapa decidida ni una solicitud cerrada', () => {
    expect(canChangeApprover('PENDING', approver('approved'))).toBe(false);
    expect(canChangeApprover('APPROVED', approver('PENDING'))).toBe(false);
  });

  it('permite el cambio aunque no llegue el estado de la solicitud', () => {
    expect(canChangeApprover('', approver('PENDING'))).toBe(true);
  });

  it('solo cambia bandejas de aprobador', () => {
    expect(canChangeApprover('PENDING', { ...approver('PENDING'), tipo: 'uploader' })).toBe(false);
    expect(canChangeApprover('PENDING', { ...approver('PENDING'), tipo: 'viewer' })).toBe(false);
  });

  it('no permite el cambio si falta la etapa o su estado', () => {
    expect(canChangeApprover('PENDING', approver(''))).toBe(false);
    expect(canChangeApprover('PENDING', { ...approver('PENDING'), id: '' })).toBe(false);
  });
});
