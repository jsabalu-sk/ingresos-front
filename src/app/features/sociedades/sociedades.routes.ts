import { Routes } from '@angular/router';
import { ApiLocationRepository, LocationRepository } from '@core/locations';

export const SOCIEDADES_ROUTES: Routes = [
  {
    path: '',
    title: 'Sociedades y sedes · ingresa',
    providers: [{ provide: LocationRepository, useClass: ApiLocationRepository }],
    loadComponent: () =>
      import('./pages/organizations/organizations.page').then((m) => m.OrganizationsPage),
  },
];
