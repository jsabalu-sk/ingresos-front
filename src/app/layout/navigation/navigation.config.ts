import { APP_PATHS } from '@core/config/app-paths';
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
      { label: 'Bandeja', route: APP_PATHS.requestInbox, access: 'requests' },
      { label: 'Ampliaciones', route: APP_PATHS.requestExtensions, access: 'extensionReview' },
    ],
  },
  {
    label: 'Control de acceso',
    access: 'gate',
    items: [{ label: 'Garita', route: APP_PATHS.accessGate }],
  },
  {
    label: 'Administración',
    access: 'entryAdmin',
    items: [{ label: 'Todas las solicitudes', route: APP_PATHS.requestAdmin }],
  },
  {
    label: 'Configuraciones',
    access: 'settings',
    items: [
      { label: 'Sociedades y Sedes', route: APP_PATHS.settingsCompanies },
      { label: 'Aprobadores', route: APP_PATHS.settingsApprovers },
      { label: 'Solicitudes ingreso', route: APP_PATHS.settingsRequestTypes },
      { label: 'Usuarios y permisos', route: APP_PATHS.settingsUsers },
      { label: 'Trabajadores', route: APP_PATHS.settingsWorkers },
    ],
  },
  {
    label: 'Plataforma',
    access: 'platform',
    items: [{ label: 'Empresas', route: APP_PATHS.platformCompanies }],
  },
];
