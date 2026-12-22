import { Route, Routes } from '@angular/router';
import { accessGuard, authGuard, tenantGuard } from '@core/auth/auth.guards';
import { APP_PATHS, AppPath } from '@core/config/app-paths';
import { openNotificationGuard } from '@core/notifications';
import { AuthLayoutComponent } from '@layout/auth-layout/auth-layout.component';
import { MainLayoutComponent } from '@layout/main-layout/main-layout.component';

/** Ruta provisional para una opción del menú que aún no tiene pantalla. */
function comingSoon(path: AppPath, heading: string, extra: Partial<Route> = {}): Route {
  return {
    path: path.slice(1),
    title: `${heading} · ingresa`,
    data: { heading },
    loadComponent: () =>
      import('@features/coming-soon/coming-soon.page').then((m) => m.ComingSoonPage),
    ...extra,
  };
}

const adminOnly: Partial<Route> = {
  canActivate: [accessGuard('settings')],
};
const inductionsAccess: Partial<Route> = { canActivate: [accessGuard('inductions')] };
const superadminOnly: Partial<Route> = {
  canActivate: [accessGuard('platform')],
};

export const routes: Routes = [
  {
    path: 'auth',
    component: AuthLayoutComponent,
    loadChildren: () => import('@features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
  },

  // Aviso tocado con la web cerrada: sin authGuard, porque puede llegar sin sesión.
  {
    path: `${APP_PATHS.notifications.slice(1)}/abrir`,
    canActivate: [openNotificationGuard],
    children: [],
  },
  // Ruta que el backend pone por defecto en los avisos (PUSH_TRAY_URL_TEMPLATE).
  { path: 'entry-trays/:id', redirectTo: '/solicitudes/:id' },

  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [authGuard, tenantGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: APP_PATHS.home.slice(1) },
      {
        path: APP_PATHS.home.slice(1),
        title: 'Inicio · ingresa',
        loadComponent: () =>
          import('@features/dashboard/dashboard.page').then((m) => m.DashboardPage),
      },
      {
        path: APP_PATHS.notifications.slice(1),
        loadChildren: () =>
          import('@features/notificaciones/notificaciones.routes').then(
            (m) => m.NOTIFICACIONES_ROUTES,
          ),
      },
      // Va antes de 'inducciones' para que no la capture la ruta ':id' del módulo.
      comingSoon(APP_PATHS.inductionCollaborators, 'Colaboradores', inductionsAccess),
      {
        path: APP_PATHS.inductions.slice(1),
        ...inductionsAccess,
        loadChildren: () =>
          import('@features/inducciones/inducciones.routes').then((m) => m.INDUCCIONES_ROUTES),
      },
      {
        path: 'solicitudes',
        loadChildren: () =>
          import('@features/solicitudes/solicitudes.routes').then((m) => m.SOLICITUDES_ROUTES),
      },
      {
        path: APP_PATHS.accessGate.slice(1),
        canActivate: [accessGuard('gate')],
        loadChildren: () => import('@features/garita/garita.routes').then((m) => m.GARITA_ROUTES),
      },
      {
        path: APP_PATHS.settingsCompanies.slice(1),
        ...adminOnly,
        loadChildren: () =>
          import('@features/sociedades/sociedades.routes').then((m) => m.SOCIEDADES_ROUTES),
      },
      {
        path: APP_PATHS.settingsApprovers.slice(1),
        ...adminOnly,
        loadChildren: () =>
          import('@features/aprobadores/aprobadores.routes').then((m) => m.APROBADORES_ROUTES),
      },
      {
        path: APP_PATHS.settingsRequestTypes.slice(1),
        ...adminOnly,
        loadChildren: () =>
          import('@features/tipos-ingreso/tipos-ingreso.routes').then((m) => m.TIPOS_INGRESO_ROUTES),
      },
      {
        path: APP_PATHS.settingsUsers.slice(1),
        ...adminOnly,
        loadChildren: () =>
          import('@features/usuarios/usuarios.routes').then((m) => m.USUARIOS_ROUTES),
      },
      {
        path: APP_PATHS.settingsWorkers.slice(1),
        ...adminOnly,
        loadChildren: () =>
          import('@features/trabajadores/trabajadores.routes').then(
            (m) => m.TRABAJADORES_ROUTES,
          ),
      },
      {
        path: APP_PATHS.platformCompanies.slice(1),
        ...superadminOnly,
        loadChildren: () =>
          import('@features/empresas/empresas.routes').then((m) => m.EMPRESAS_ROUTES),
      },
    ],
  },

  { path: '**', redirectTo: '' },
];
