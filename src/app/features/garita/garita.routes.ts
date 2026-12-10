import { Routes } from '@angular/router';
import { ApiGateRepository } from './data/api-gate.repository';
import { GateRepository } from './data/gate.repository';

export const GARITA_ROUTES: Routes = [
  {
    path: '',
    title: 'Garita · ingresa',
    providers: [{ provide: GateRepository, useClass: ApiGateRepository }],
    loadComponent: () => import('./pages/gate/gate.page').then((m) => m.GatePage),
  },
];
