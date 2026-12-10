import { describe, expect, it } from 'vitest';
import { toCreateUserDto, toSystemUser, toUpdateUserDto, toUserRoles } from './user-mappers';

describe('user-mappers', () => {
  it('lee el usuario de GET /users, con o sin id', () => {
    expect(
      toSystemUser({ usuario_id: 'u1', usuario_nombre: 'Ana', usuario_email: 'a@x.pe' }),
    ).toEqual({
      id: 'u1',
      nombre: 'Ana',
      email: 'a@x.pe',
      creadoEn: null,
      actualizadoEn: null,
      documentos: [],
    });
    expect(toSystemUser({ usuario_nombre: 'Ana', usuario_email: 'a@x.pe' }).id).toBeNull();
  });

  it('lee el detalle de GET /users/{id} sin la contraseña', () => {
    const user = toSystemUser({
      usuario_id: 'u1',
      usuario_nombre: 'Ana',
      usuario_email: 'a@x.pe',
      usuario_password: 'hash',
      created_at: '2026-11-25T11:51:08.105Z',
      updated_at: null,
      documents: [{ type: 'DNI', number: '12345678' }],
    });
    expect(user.creadoEn).toBe('2026-11-25T11:51:08.105Z');
    expect(user.actualizadoEn).toBeNull();
    expect(user.documentos).toEqual([{ tipo: 'DNI', numero: '12345678' }]);
    expect(JSON.stringify(user)).not.toContain('hash');
  });

  it('arma los cuerpos de crear y editar', () => {
    expect(
      toCreateUserDto({ nombre: ' Ana ', email: ' A@X.pe ', password: 'secreta1' }, 'Desarrollo'),
    ).toEqual({
      usuario_nombre: 'Ana',
      usuario_email: 'a@x.pe',
      usuario_password: 'secreta1',
      schema_name: 'Desarrollo',
    });
    expect(toUpdateUserDto({ nombre: 'Ana P', email: 'a@x.pe' })).toEqual({
      usuario_nombre: 'Ana P',
      usuario_email: 'a@x.pe',
    });
  });

  it('lee roles planos o anidados en la asignación y descarta los que no traen id', () => {
    expect(
      toUserRoles([
        { rol_id: 'r1', rol_nombre: 'Administrador', description: 'Todo' },
        { usuario_rol_id: 'x', rol: { rol_id: 'r2', name: 'Gestor' } },
        { name: 'sin id' },
      ]),
    ).toEqual([
      { id: 'r1', nombre: 'Administrador', descripcion: 'Todo' },
      { id: 'r2', nombre: 'Gestor', descripcion: null },
    ]);
  });

  it('lee roles dentro de `roles`', () => {
    expect(toUserRoles({ roles: [{ id: 'r1' }] })).toEqual([
      { id: 'r1', nombre: 'r1', descripcion: null },
    ]);
  });
});
