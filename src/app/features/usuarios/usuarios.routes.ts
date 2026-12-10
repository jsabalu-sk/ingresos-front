import { Routes } from '@angular/router';
import { ApiUsersRepository } from './data/api-users.repository';
import { UsersRepository } from './data/users.repository';

export const USUARIOS_ROUTES: Routes = [
  {
    path: '',
    title: 'Usuarios · ingresa',
    providers: [{ provide: UsersRepository, useClass: ApiUsersRepository }],
    loadComponent: () => import('./pages/users/users.page').then((m) => m.UsersPage),
  },
];
