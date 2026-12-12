export const ROLES = {
  SUPERADMIN: 'superadmin',
  ADMIN: 'admin',
  ENTRY_ADMIN: 'admin_ingresos',
  OPERADOR: 'operador',
  CONSULTA: 'consulta',
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const ROLE_LABELS: Readonly<Record<Role, string>> = {
  superadmin: 'Súper administrador',
  admin: 'Administrador',
  admin_ingresos: 'Administrador de ingresos',
  operador: 'Operador',
  consulta: 'Consulta',
};
