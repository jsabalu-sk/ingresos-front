import { Routes } from '@angular/router';
import { accessGuard } from '@core/auth/auth.guards';
import { EntryRuleRepository, LocalEntryRuleRepository } from '@core/entry-types';
import { ApiLocationRepository, LocationRepository } from '@core/locations';

export const TIPOS_INGRESO_ROUTES: Routes = [
  {
    path: '',
    title: 'Solicitudes de ingreso · ingresa',
    loadComponent: () =>
      import('./pages/entry-types/entry-types.page').then((m) => m.EntryTypesPage),
  },
  {
    path: ':tipo/reglas',
    title: 'Reglas del tipo de ingreso · ingresa',
    canActivate: [accessGuard('entryRules')],
    providers: [
      { provide: LocationRepository, useClass: ApiLocationRepository },
      // Sin servicio de reglas aún (pendiente 60): se guardan en el navegador.
      { provide: EntryRuleRepository, useClass: LocalEntryRuleRepository },
    ],
    loadComponent: () =>
      import('./pages/entry-rules/entry-rules.page').then((m) => m.EntryRulesPage),
  },
  {
    path: ':tipo',
    title: 'Tipo de ingreso · ingresa',
    loadComponent: () =>
      import('./pages/entry-type-edit/entry-type-edit.page').then((m) => m.EntryTypeEditPage),
  },
];
