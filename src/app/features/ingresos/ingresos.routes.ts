import { Routes } from '@angular/router';
import { featureGuard } from '@core/auth/auth.guards';
import { DATA_SOURCES } from '@core/config/data-sources';
import { FEATURES } from '@core/config/features';
import { provideRepository } from '@core/data';
import { ApiIngresosRepository } from './data/api-ingresos.repository';
import { IngresosRepository } from './data/ingresos.repository';
import { MockIngresosRepository } from './data/mock-ingresos.repository';

export const INGRESOS_ROUTES: Routes = [
  {
    path: '',
    canActivate: [featureGuard(FEATURES.INGRESOS)],
    providers: [
      provideRepository(IngresosRepository, {
        source: DATA_SOURCES.INGRESOS,
        api: ApiIngresosRepository,
        mock: MockIngresosRepository,
      }),
    ],
    children: [
      {
        path: '',
        title: 'Ingresos',
        loadComponent: () => import('./pages/ingresos-list.page').then((m) => m.IngresosListPage),
      },
    ],
  },
];
