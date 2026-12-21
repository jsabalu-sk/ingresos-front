import { Routes } from '@angular/router';

export const USUARIOS_ROUTES: Routes = [
  {
    path: '',
    title: 'Usuarios · ingresa',
    loadComponent: () => import('./pages/users/users.page').then((m) => m.UsersPage),
  },
];
