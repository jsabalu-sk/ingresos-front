import { Id } from '@core/models';

/** Sociedad de la empresa (`locations/organization`). */
export interface Organization {
  readonly id: Id;
  readonly nombre: string;
}

/** Sede de una sociedad (`locations/location`). */
export interface Location {
  readonly id: Id;
  readonly nombre: string;
  readonly organizationId: Id;
}

export interface NewOrganization {
  readonly nombre: string;
}

export interface NewLocation {
  readonly organizationId: Id;
  readonly nombre: string;
}
