import { Routes } from '@angular/router';

export const TRABAJADORES_ROUTES: Routes = [
  {
    path: '',
    title: 'Trabajadores · ingresa',
    loadComponent: () => import('./pages/employees/employees.page').then((m) => m.EmployeesPage),
  },
];
