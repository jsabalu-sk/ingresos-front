import { Routes } from '@angular/router';

export const EMPRESAS_ROUTES: Routes = [
  {
    path: '',
    title: 'Empresas · ingresa',
    loadComponent: () => import('./pages/companies/companies.page').then((m) => m.CompaniesPage),
  },
];
