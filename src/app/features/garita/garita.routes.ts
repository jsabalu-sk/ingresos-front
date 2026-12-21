import { Routes } from '@angular/router';

export const GARITA_ROUTES: Routes = [
  {
    path: '',
    title: 'Garita · ingresa',
    loadComponent: () => import('./pages/gate/gate.page').then((m) => m.GatePage),
  },
];
