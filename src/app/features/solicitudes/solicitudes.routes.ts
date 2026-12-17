import { Routes } from '@angular/router';
import { accessGuard, traysGuard } from '@core/auth/auth.guards';
import { DATA_SOURCES } from '@core/config/data-sources';
import { provideRepository } from '@core/data';
import { ApiEntryAdminRepository } from './data/api-entry-admin.repository';
import { EntryAdminRepository } from './data/entry-admin.repository';
import { ApiEntryExtensionRepository } from './data/api-entry-extension.repository';
import { EntryExtensionRepository } from './data/entry-extension.repository';
import { ApiEntryHistoryRepository } from './data/api-entry-history.repository';
import { EntryHistoryRepository } from './data/entry-history.repository';
import { MockEntryHistoryRepository } from './data/mock-entry-history.repository';
import { ApiEntryReviewRepository } from './data/api-entry-review.repository';
import { EntryReviewRepository } from './data/entry-review.repository';
import { ApiEntryCatalogRepository } from './data/api-entry-catalog.repository';
import { ApiEntryRequestRepository } from './data/api-entry-request.repository';
import { EntryCatalogRepository } from './data/entry-catalog.repository';
import { ApiEntryRequirementRepository } from './data/api-entry-requirement.repository';
import { EntryRequirementRepository } from './data/entry-requirement.repository';
import { EntryRequestRepository } from './data/entry-request.repository';

export const SOLICITUDES_ROUTES: Routes = [
  {
    path: '',
    providers: [
      { provide: EntryCatalogRepository, useClass: ApiEntryCatalogRepository },
      { provide: EntryRequestRepository, useClass: ApiEntryRequestRepository },
      { provide: EntryRequirementRepository, useClass: ApiEntryRequirementRepository },
      // Sin servicio de historial aún: simulado en desarrollo (mockOverrides.entryHistory).
      provideRepository(EntryHistoryRepository, {
        source: DATA_SOURCES.ENTRY_HISTORY,
        api: ApiEntryHistoryRepository,
        mock: MockEntryHistoryRepository,
      }),
      { provide: EntryAdminRepository, useClass: ApiEntryAdminRepository },
      // Envío (real) y decisión por etapa (ruta provisional): el estado siempre sale del backend.
      { provide: EntryReviewRepository, useClass: ApiEntryReviewRepository },
      { provide: EntryExtensionRepository, useClass: ApiEntryExtensionRepository },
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
      // Antes de ':id' para que no la capture. Gestión revisa las ampliaciones de toda la empresa.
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
