import { Routes } from '@angular/router';
import { ApiInductionRepository } from './data/api-induction.repository';
import { InductionRepository } from './data/induction.repository';

export const INDUCCIONES_ROUTES: Routes = [
  {
    path: '',
    providers: [{ provide: InductionRepository, useClass: ApiInductionRepository }],
    children: [
      {
        path: '',
        title: 'Inducciones · ingresa',
        loadComponent: () =>
          import('./pages/induction-list/induction-list.page').then((m) => m.InductionListPage),
      },
      {
        path: 'nueva',
        title: 'Nueva inducción · ingresa',
        loadComponent: () =>
          import('./pages/new-induction/new-induction.page').then((m) => m.NewInductionPage),
      },
      {
        path: ':id',
        title: 'Detalle de inducción · ingresa',
        loadComponent: () =>
          import('./pages/induction-detail/induction-detail.page').then(
            (m) => m.InductionDetailPage,
          ),
      },
    ],
  },
];
