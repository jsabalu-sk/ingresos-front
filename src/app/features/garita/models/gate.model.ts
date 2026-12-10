import { Person } from '@core/people';

/** Persona buscada en garita. */
export interface GatePerson {
  readonly tipoDocumento: string;
  readonly numeroDocumento: string;
  /** Nombre completo, si el backend lo envía. */
  readonly nombre: string;
}

/** Solicitud vigente de la persona y si puede ingresar con ella. */
export interface GateEntry {
  /** `entry_customer_id`: la persona dentro de esa solicitud (se usa para registrar la marca). */
  readonly personaSolicitudId: string;
  readonly numero: string;
  readonly tipo: string;
  readonly estado: string;
  readonly autorizado: boolean;
  /** Motivo o aviso del backend (p. ej. por qué no está autorizado). */
  readonly mensaje: string;
}

/** Resultado de POST /entry-mark/search. */
export interface GateSearchResult {
  readonly persona: GatePerson;
  readonly solicitudes: readonly GateEntry[];
}

export interface GateSearchQuery {
  readonly tipoDocumento: string;
  readonly numeroDocumento: string;
}

/** Tipo de marca en garita (`type_mark`). */
export type GateMarkType = 'INGRESO' | 'SALIDA';

/** Marca registrada en garita (una por cada elemento de `marks` de GET /entry-mark/marks). */
export interface GateMark {
  readonly id: string;
  readonly persona: Person;
  readonly numero: string;
  readonly tipo: string;
  /** `type_mark`; `null` si llega un valor desconocido. */
  readonly tipoMarca: GateMarkType | null;
  readonly mensaje: string;
  /** Fecha y hora de la marca (ISO), si el backend la envía. */
  readonly fecha: string | null;
}
