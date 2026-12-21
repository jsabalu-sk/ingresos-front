import { Routes } from '@angular/router';

export const APROBADORES_ROUTES: Routes = [
  {
    path: '',
    title: 'Aprobadores · ingresa',
    loadComponent: () => import('./pages/approvers/approvers.page').then((m) => m.ApproversPage),
  },
];
