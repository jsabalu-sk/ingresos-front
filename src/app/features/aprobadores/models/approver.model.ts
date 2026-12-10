import { ApproverProfile } from '@core/config/profiles';
import { Id } from '@core/models';

/** Usuario asociado a una sede con un perfil aprobador (`mantainer/association-location`). */
export interface ApproverAssignment {
  /** Id de la asociación, si el backend lo envía. */
  readonly id: Id | null;
  readonly usuarioId: Id;
  /** Nombre y correo si vienen en la respuesta; si no, la página los completa con la lista de usuarios. */
  readonly usuarioNombre: string | null;
  readonly usuarioEmail: string | null;
  readonly locationId: Id;
  /** Nombre de la sede si viene; si no, la página lo completa con la lista de sedes. */
  readonly locationNombre: string | null;
  /** Sociedad (`organization_name`); si no viene, la página la busca por la sede. */
  readonly organizacionNombre: string | null;
  /** Texto tal como llega (normalmente un ApproverProfile). */
  readonly profile: string;
}

export interface NewApproverAssignment {
  readonly usuarioId: Id;
  readonly locationId: Id;
  readonly profile: ApproverProfile;
}

/** Filtros del listado (`?profile=&page=&limit=`). `profile` es obligatorio: sin él el backend responde error. */
export interface ApproverQuery {
  readonly profile: ApproverProfile;
  readonly page: number;
  readonly pageSize: number;
}

/** Usuario elegible en el modal "Asociar usuario". */
export interface ApproverUserOption {
  readonly id: Id;
  readonly nombre: string;
  readonly email: string;
}
