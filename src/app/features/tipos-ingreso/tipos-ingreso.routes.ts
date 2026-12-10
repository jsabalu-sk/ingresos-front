import { Routes } from '@angular/router';

export const TIPOS_INGRESO_ROUTES: Routes = [
  {
    path: '',
    title: 'Solicitudes de ingreso · ingresa',
    loadComponent: () =>
      import('./pages/entry-types/entry-types.page').then((m) => m.EntryTypesPage),
  },
  {
    path: ':tipo',
    title: 'Tipo de ingreso · ingresa',
    loadComponent: () =>
      import('./pages/entry-type-edit/entry-type-edit.page').then((m) => m.EntryTypeEditPage),
  },
];
