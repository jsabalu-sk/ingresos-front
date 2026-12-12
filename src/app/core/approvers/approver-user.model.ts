import { Id } from '@core/models';

/** Usuario con rol aprobador que se puede elegir en un selector. */
export interface ApproverUserOption {
  readonly id: Id;
  readonly nombre: string;
  readonly email: string;
}
