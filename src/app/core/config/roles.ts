export const ROLES = {
  SUPERADMIN: 'superadmin',
  ADMIN: 'admin',
  OPERADOR: 'operador',
  CONSULTA: 'consulta',
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const ROLE_LABELS: Readonly<Record<Role, string>> = {
  superadmin: 'Súper administrador',
  admin: 'Administrador',
  operador: 'Operador',
  consulta: 'Consulta',
};
