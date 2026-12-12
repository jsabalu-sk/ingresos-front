import { APP_PATHS } from '@core/config/app-paths';
import { ROLES } from '@core/config/roles';
import { NavSection } from './nav-item.model';

/** Menú lateral del portal (pantalla 07 del diseño). */
export const NAV_SECTIONS: readonly NavSection[] = [
  { items: [{ label: 'Inicio', route: APP_PATHS.home, exact: true }] },
  {
    label: 'Inducciones',
    access: 'inductions',
    items: [
      { label: 'Nueva Inducción', route: APP_PATHS.inductionNew },
      // La lista de inducciones; solo se marca activa en /inducciones (no en /inducciones/nueva).
      { label: 'Evaluaciones', route: APP_PATHS.inductions, exact: true },
      { label: 'Colaboradores', route: APP_PATHS.inductionCollaborators },
    ],
  },
  {
    label: 'Solicitudes',
    items: [
      { label: 'Nueva Solicitud', route: APP_PATHS.requestNew, access: 'newRequest' },
      { label: 'Bandeja', route: APP_PATHS.requestInbox },
    ],
  },
  {
    label: 'Control de acceso',
    access: 'gate',
    items: [{ label: 'Garita', route: APP_PATHS.accessGate }],
  },
  {
    label: 'Administración',
    roles: [ROLES.ADMIN, ROLES.ENTRY_ADMIN],
    access: 'entryAdmin',
    items: [{ label: 'Todas las solicitudes', route: APP_PATHS.requestAdmin }],
  },
  {
    label: 'Configuraciones',
    roles: [ROLES.ADMIN],
    access: 'settings',
    items: [
      { label: 'Sociedades y Sedes', route: APP_PATHS.settingsCompanies },
      { label: 'Aprobadores', route: APP_PATHS.settingsApprovers },
      { label: 'Solicitudes ingreso', route: APP_PATHS.settingsRequestTypes },
      { label: 'Usuarios y permisos', route: APP_PATHS.settingsUsers },
    ],
  },
  {
    label: 'Plataforma',
    roles: [ROLES.SUPERADMIN],
    access: 'platform',
    items: [{ label: 'Empresas', route: APP_PATHS.platformCompanies }],
  },
];
