import { Routes } from '@angular/router';
import { companySelectedGuard, guestGuard } from '@core/auth/auth.guards';

export const AUTH_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'buscar-empresa' },
  {
    path: 'buscar-empresa',
    canActivate: [guestGuard],
    title: 'Buscar empresa · ingresa',
    loadComponent: () =>
      import('./search-tenant/search-tenant.page').then((m) => m.SearchTenantPage),
  },
  {
    path: 'seleccionar-empresa',
    canActivate: [guestGuard],
    title: 'Seleccionar empresa · ingresa',
    loadComponent: () =>
      import('./select-tenant/select-tenant.page').then((m) => m.SelectTenantPage),
  },
  {
    path: 'login',
    canActivate: [guestGuard, companySelectedGuard],
    title: 'Iniciar sesión · ingresa',
    loadComponent: () => import('./login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'recuperar-cuenta',
    canActivate: [guestGuard, companySelectedGuard],
    title: 'Recuperar cuenta · ingresa',
    loadComponent: () =>
      import('./recover-account/recover-account.page').then((m) => m.RecoverAccountPage),
  },
  // Enlace del correo: sin empresa elegida, porque puede abrirse en otro navegador.
  {
    path: 'nueva-contrasena',
    canActivate: [guestGuard],
    title: 'Nueva contraseña · ingresa',
    loadComponent: () =>
      import('./reset-password/reset-password.page').then((m) => m.ResetPasswordPage),
  },
  {
    path: 'correo-enviado',
    canActivate: [guestGuard, companySelectedGuard],
    title: 'Correo enviado · ingresa',
    loadComponent: () =>
      import('./recovery-sent/recovery-sent.page').then((m) => m.RecoverySentPage),
  },
];
