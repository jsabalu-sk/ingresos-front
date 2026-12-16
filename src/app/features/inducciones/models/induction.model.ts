import { Entity } from '@core/models';
import { Person } from '@core/people';

export const INDUCTION_TYPES = {
  GENERAL: 'general',
  MINA: 'mina',
} as const;

export type InductionType = (typeof INDUCTION_TYPES)[keyof typeof INDUCTION_TYPES];

export const INDUCTION_TYPE_LABELS: Readonly<Record<InductionType, string>> = {
  general: 'General',
  mina: 'Mina',
};

export const INDUCTION_STATUS = {
  PENDIENTE: 'pendiente',
  EN_PROGRESO: 'en_progreso',
  APROBADO: 'aprobado',
  DESAPROBADO: 'desaprobado',
} as const;

export type InductionStatus = (typeof INDUCTION_STATUS)[keyof typeof INDUCTION_STATUS];

export type InductionResult =
  typeof INDUCTION_STATUS.APROBADO | typeof INDUCTION_STATUS.DESAPROBADO;

/** Persona inducida: es la persona común del sistema. */
export type InductionPerson = Person;

/** Archivo de evidencia; `storageKey` null si el backend no envía la clave para abrirlo. */
export interface InductionEvidence {
  readonly nombre: string;
  readonly storageKey: string | null;
}

export interface InductionEvaluation {
  /** Fechas yyyy-MM-dd; vacías si el backend no las envía. */
  readonly inicio: string;
  readonly fin: string;
  readonly horas: number;
  readonly resultado: InductionResult;
  readonly comentario?: string;
}

export interface Induction extends Entity {
  readonly persona: InductionPerson;
  /** null cuando el backend no informa el tipo. */
  readonly tipo: InductionType | null;
  readonly estado: InductionStatus;
  readonly evidencia?: InductionEvidence;
  readonly evaluacion?: InductionEvaluation;
}

export interface NewInduction {
  readonly persona: InductionPerson;
  readonly tipo: InductionType;
}

/** Texto del tipo de inducción, o guion si no se conoce. */
export function typeLabel(tipo: InductionType | null): string {
  return tipo ? INDUCTION_TYPE_LABELS[tipo] : '—';
}
