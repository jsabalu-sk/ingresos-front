import { APP_PATHS } from '@core/config/app-paths';
import { NavSection } from './nav-item.model';

/** Menú lateral del portal (pantalla 04 del rediseño). */
export const NAV_SECTIONS: readonly NavSection[] = [
  { items: [{ label: 'Inicio', icon: 'home', route: APP_PATHS.home, exact: true }] },
  {
    label: 'Inducciones',
    access: 'inductions',
    items: [
      { label: 'Nueva inducción', icon: 'clipboard', route: APP_PATHS.inductionNew },
      // La lista de inducciones; solo se marca activa en /inducciones (no en /inducciones/nueva).
      { label: 'Evaluaciones', icon: 'checklist', route: APP_PATHS.inductions, exact: true },
      { label: 'Colaboradores', icon: 'users', route: APP_PATHS.inductionCollaborators },
    ],
  },
  {
    label: 'Solicitudes',
    items: [
      {
        label: 'Nueva solicitud',
        icon: 'file-plus',
        route: APP_PATHS.requestNew,
        access: 'newRequest',
      },
      { label: 'Bandeja', icon: 'inbox', route: APP_PATHS.requestInbox, access: 'requests' },
      {
        label: 'Ampliaciones',
        icon: 'calendar',
        route: APP_PATHS.requestExtensions,
        access: 'extensionReview',
      },
    ],
  },
  {
    label: 'Control de acceso',
    access: 'gate',
    items: [{ label: 'Garita', icon: 'key', route: APP_PATHS.accessGate }],
  },
  {
    label: 'Administración',
    access: 'entryAdmin',
    items: [{ label: 'Todas las solicitudes', icon: 'folder', route: APP_PATHS.requestAdmin }],
  },
  {
    label: 'Configuraciones',
    access: 'settings',
    items: [
      { label: 'Sociedades y sedes', icon: 'building', route: APP_PATHS.settingsCompanies },
      { label: 'Aprobadores', icon: 'user-check', route: APP_PATHS.settingsApprovers },
      { label: 'Solicitudes de ingreso', icon: 'file-text', route: APP_PATHS.settingsRequestTypes },
      { label: 'Usuarios y permisos', icon: 'settings', route: APP_PATHS.settingsUsers },
      { label: 'Trabajadores', icon: 'id-card', route: APP_PATHS.settingsWorkers },
    ],
  },
  {
    label: 'Plataforma',
    access: 'platform',
    items: [{ label: 'Empresas', icon: 'building', route: APP_PATHS.platformCompanies }],
  },
];
