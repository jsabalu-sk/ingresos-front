import { Routes } from '@angular/router';

export const SOCIEDADES_ROUTES: Routes = [
  {
    path: '',
    title: 'Sociedades y sedes · ingresa',
    loadComponent: () =>
      import('./pages/organizations/organizations.page').then((m) => m.OrganizationsPage),
  },
];
