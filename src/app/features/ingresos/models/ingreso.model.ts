import { Entity, IsoDateString } from '@core/models';
import { BadgeColor } from '@shared/ui';

export const INGRESO_ESTADOS = {
  REGISTRADO: 'registrado',
  ANULADO: 'anulado',
} as const;

export type IngresoEstado = (typeof INGRESO_ESTADOS)[keyof typeof INGRESO_ESTADOS];

export const INGRESO_ESTADO_VIEW: Readonly<
  Record<IngresoEstado, { label: string; color: BadgeColor }>
> = {
  registrado: { label: 'Registrado', color: 'success' },
  anulado: { label: 'Anulado', color: 'danger' },
};

export interface Ingreso extends Entity {
  readonly fecha: IsoDateString;
  readonly concepto: string;
  readonly monto: number;
  readonly estado: IngresoEstado;
}

export type CreateIngresoDto = Omit<Ingreso, 'id' | 'estado'>;
export type UpdateIngresoDto = Partial<CreateIngresoDto>;
