import { Routes } from '@angular/router';
import { ApiApproverUserRepository, ApproverUserRepository } from '@core/approvers';
import { ApiLocationRepository, LocationRepository } from '@core/locations';
import { ApiApproversRepository } from './data/api-approvers.repository';
import { ApproversRepository } from './data/approvers.repository';

export const APROBADORES_ROUTES: Routes = [
  {
    path: '',
    title: 'Aprobadores · ingresa',
    providers: [
      { provide: ApproversRepository, useClass: ApiApproversRepository },
      { provide: ApproverUserRepository, useClass: ApiApproverUserRepository },
      { provide: LocationRepository, useClass: ApiLocationRepository },
    ],
    loadComponent: () => import('./pages/approvers/approvers.page').then((m) => m.ApproversPage),
  },
];
