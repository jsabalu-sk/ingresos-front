import { TRAY_PROFILE } from '@core/config/profiles';
import { ROLES } from '@core/config/roles';
import { extractToken, toAuthToken, toUser } from './auth-mappers';

describe('extractToken', () => {
  it('lee los nombres habituales del token', () => {
    expect(extractToken({ access_token: 'a' })).toBe('a');
    expect(extractToken({ accessToken: 'b' })).toBe('b');
    expect(extractToken({ data: { token: 'c' } })).toBe('c');
  });

  it('lee el formato real del backend: token.accessToken con refresh y duración', () => {
    const body = {
      usuario_id: 'u-1',
      usuario_nombre: 'William Castro',
      usuario_email: 'w@x.com',
      token: { accessToken: 'abc', refreshToken: 'r1', expiresIn: 900 },
    };
    expect(extractToken(body)).toBe('abc');
    expect(toAuthToken(body)).toEqual({ token: 'abc', refreshToken: 'r1', expiresIn: 900 });
    expect(toUser(body, 'f@x.com')).toEqual({
      id: 'u-1',
      nombre: 'William Castro',
      email: 'w@x.com',
      roles: [],
      roleNames: [],
      trayProfiles: [],
    });
  });

  it('devuelve null si no hay token', () => {
    expect(extractToken({ message: 'ok' })).toBeNull();
    expect(extractToken(null)).toBeNull();
  });
});

describe('toUser', () => {
  it('arma el usuario desde la raíz o desde `user`', () => {
    expect(
      toUser({ user: { id: 5, name: 'María García', email: 'm@x.com', role: 'ADMIN' } }, 'f@x.com'),
    ).toEqual({
      id: '5',
      nombre: 'María García',
      email: 'm@x.com',
      roles: [ROLES.ADMIN],
      roleNames: ['ADMIN'],
      trayProfiles: [],
    });
  });

  it('usa nombres separados, ignora roles desconocidos y cae al correo del login', () => {
    const user = toUser(
      { id: 1, first_name: 'Ana', paternal_last_name: 'Ruiz', roles: [{ name: 'x' }] },
      'a@x.com',
    );
    expect(user).toEqual({
      id: '1',
      nombre: 'Ana Ruiz',
      email: 'a@x.com',
      roles: [],
      roleNames: ['x'],
      trayProfiles: [],
    });
  });

  it('lee el formato real de /auth/me: las bandejas salen de profiles, no de roles', () => {
    const user = toUser(
      {
        usuario_id: 'u-9',
        usuario_nombre: 'proveedor1',
        usuario_email: 'p@x.com',
        roles: [{ rol_nombre: 'Proveedor' }],
        profiles: ['user_provider', 'user_salud'],
        authenticated: true,
      },
      'f@x.com',
    );
    expect(user.trayProfiles).toEqual([
      TRAY_PROFILE.PROFILE_PROVIDER,
      TRAY_PROFILE.PROFILE_SALUD,
    ]);
    expect(user.roles).toEqual([ROLES.PROVIDER]);
  });

  it('usa `profiles` (login y /auth/me) y descarta códigos desconocidos', () => {
    const user = toUser(
      {
        usuario_id: 'u-9',
        roles: [{ rol_nombre: 'Gestor' }],
        profiles: ['user_provider', ' USER_SMA ', 'user_otro', 7, 'user_provider'],
      },
      'f@x.com',
    );
    expect(user.trayProfiles).toEqual([TRAY_PROFILE.PROFILE_PROVIDER, TRAY_PROFILE.PROFILE_SMA]);
  });

  it('lee el formato real: profiles ["user_salud"]', () => {
    const user = toUser({ usuario_id: 'u-3', profiles: ['user_salud'] }, 'a@x.com');
    expect(user.trayProfiles).toEqual([TRAY_PROFILE.PROFILE_SALUD]);
  });

  it('descarta elementos que no son texto', () => {
    const user = toUser({ profiles: [{ profile: 'user_salud' }, null] }, 'a@x.com');
    expect(user.trayProfiles).toEqual([]);
  });

  it('sin `profiles` el usuario no tiene bandejas (no se deducen de los roles)', () => {
    const user = toUser({ roles: [{ rol_nombre: 'Proveedor' }] }, 'a@x.com');
    expect(user.trayProfiles).toEqual([]);
  });

  it('con `profiles` vacío no deduce bandejas desde los roles', () => {
    const user = toUser({ roles: [{ rol_nombre: 'Proveedor' }], profiles: [] }, 'a@x.com');
    expect(user.trayProfiles).toEqual([]);
  });

  it('lee el rol de administrador desde rol_nombre', () => {
    const user = toUser({ roles: [{ rol_nombre: 'Administrador' }] }, 'a@x.com');
    expect(user.roles).toEqual([ROLES.ADMIN]);
    expect(user.trayProfiles).toEqual([]);
  });

  it('reconoce los 7 roles reales de GET /users/roles (con o sin tilde)', () => {
    const names = ['Administrador', 'Aprobador', 'Developer', 'Garita', 'Inducción', 'Proveedor', 'Usuario'];
    const user = toUser({ roles: names.map((rol_nombre) => ({ rol_nombre })) }, 'a@x.com');
    expect(user.roles).toEqual([
      ROLES.ADMIN,
      ROLES.APPROVER,
      ROLES.DEVELOPER,
      ROLES.GATE,
      ROLES.INDUCTION,
      ROLES.PROVIDER,
      ROLES.USER,
    ]);
  });

  it('reconoce el rol developer en texto u objeto', () => {
    expect(toUser({ roles: ['developer'] }, 'a@x.com').roles).toEqual([ROLES.DEVELOPER]);
    expect(toUser({ roles: [{ rol_nombre: 'Developer' }] }, 'a@x.com').roles).toEqual([
      ROLES.DEVELOPER,
    ]);
  });
});
