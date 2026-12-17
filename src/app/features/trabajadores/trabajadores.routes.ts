import { Routes } from '@angular/router';
import { ApiLocationRepository, LocationRepository } from '@core/locations';
import { ApiEmployeesRepository } from './data/api-employees.repository';
import { EmployeesRepository } from './data/employees.repository';

export const TRABAJADORES_ROUTES: Routes = [
  {
    path: '',
    title: 'Trabajadores · ingresa',
    providers: [
      { provide: EmployeesRepository, useClass: ApiEmployeesRepository },
      { provide: LocationRepository, useClass: ApiLocationRepository },
    ],
    loadComponent: () => import('./pages/employees/employees.page').then((m) => m.EmployeesPage),
  },
];
