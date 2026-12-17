import { Routes } from '@angular/router';
import { ApiLocationRepository, LocationRepository } from '@core/locations';
import { ApiUsersRepository } from './data/api-users.repository';
import { UsersRepository } from './data/users.repository';

export const USUARIOS_ROUTES: Routes = [
  {
    path: '',
    title: 'Usuarios · ingresa',
    providers: [
      { provide: UsersRepository, useClass: ApiUsersRepository },
      { provide: LocationRepository, useClass: ApiLocationRepository },
    ],
    loadComponent: () => import('./pages/users/users.page').then((m) => m.UsersPage),
  },
];
