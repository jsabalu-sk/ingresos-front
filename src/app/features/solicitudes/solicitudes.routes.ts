import { Routes } from '@angular/router';
import { accessGuard, traysGuard } from '@core/auth/auth.guards';
import { DATA_SOURCES } from '@core/config/data-sources';
import { provideRepository } from '@core/data';
import { leaveGuard } from '@shared/navigation/leave.guard';
import { ApiEntryHistoryRepository } from './data/api-entry-history.repository';
import { EntryHistoryRepository } from './data/entry-history.repository';
import { MockEntryHistoryRepository } from './data/mock-entry-history.repository';

export const SOLICITUDES_ROUTES: Routes = [
  {
    path: '',
    providers: [
      // Sin servicio de historial aún: simulado en desarrollo (mockOverrides.entryHistory).
      provideRepository(EntryHistoryRepository, {
        source: DATA_SOURCES.ENTRY_HISTORY,
        api: ApiEntryHistoryRepository,
        mock: MockEntryHistoryRepository,
      }),
    ],
    children: [
      {
        path: 'bandeja',
        canActivate: [traysGuard],
        title: 'Bandeja de solicitudes · ingresa',
        loadComponent: () =>
          import('./pages/entry-inbox/entry-inbox.page').then((m) => m.EntryInboxPage),
      },
      {
        path: 'nueva',
        title: 'Nueva solicitud · ingresa',
        canActivate: [accessGuard('newRequest')],
        loadComponent: () =>
          import('./pages/new-entry-request/new-entry-request.page').then(
            (m) => m.NewEntryRequestPage,
          ),
      },
      // Antes de ':id' para que no la capture. Administración revisa las ampliaciones de toda la empresa.
      {
        path: 'ampliaciones',
        title: 'Ampliaciones · ingresa',
        canActivate: [accessGuard('extensionReview')],
        loadComponent: () =>
          import('./pages/extension-review/extension-review.page').then(
            (m) => m.ExtensionReviewPage,
          ),
      },
      // Antes de ':id' para que no la capture. Aquí :id es el entry_request_id (no hay perfil de bandeja).
      {
        path: 'administracion',
        canActivate: [accessGuard('entryAdmin')],
        children: [
          {
            path: '',
            title: 'Todas las solicitudes · ingresa',
            loadComponent: () =>
              import('./pages/entry-admin-list/entry-admin-list.page').then(
                (m) => m.EntryAdminListPage,
              ),
          },
          {
            path: ':id',
            title: 'Administrar solicitud · ingresa',
            loadComponent: () =>
              import('./pages/entry-admin-detail/entry-admin-detail.page').then(
                (m) => m.EntryAdminDetailPage,
              ),
          },
        ],
      },
      // :id es el entry_tray_id de la bandeja (cada perfil tiene el suyo). Vista única: las pestañas son rutas
      // hijas que se muestran debajo de la cabecera, para poder compartir el enlace directo (p. ej. /etapas).
      {
        path: ':id',
        canActivate: [accessGuard('requests')],
        canDeactivate: [leaveGuard],
        loadComponent: () =>
          import('./pages/entry-detail/entry-detail.page').then((m) => m.EntryDetailPage),
        children: [
          { path: '', pathMatch: 'full', redirectTo: 'requisitos' },
          {
            path: 'requisitos',
            title: 'Requisitos de la solicitud · ingresa',
            loadComponent: () =>
              import('./pages/entry-requirements/entry-requirements.page').then(
                (m) => m.EntryRequirementsPage,
              ),
          },
          {
            path: 'personas',
            title: 'Personas de la solicitud · ingresa',
            loadComponent: () =>
              import('./pages/entry-people/entry-people.page').then((m) => m.EntryPeoplePage),
          },
          {
            path: 'personas/:personId',
            title: 'Requisitos de persona · ingresa',
            loadComponent: () =>
              import('./pages/entry-person/entry-person.page').then((m) => m.EntryPersonPage),
          },
          {
            path: 'etapas',
            title: 'Etapas de aprobación · ingresa',
            loadComponent: () =>
              import('./pages/entry-stages/entry-stages.page').then((m) => m.EntryStagesPage),
          },
          {
            path: 'ampliaciones',
            title: 'Ampliaciones de la solicitud · ingresa',
            loadComponent: () =>
              import('./pages/entry-extensions/entry-extensions.page').then(
                (m) => m.EntryExtensionsPage,
              ),
          },
          {
            path: 'historial',
            title: 'Historial de la solicitud · ingresa',
            loadComponent: () =>
              import('./pages/entry-history/entry-history.page').then((m) => m.EntryHistoryPage),
          },
        ],
      },
    ],
  },
];
