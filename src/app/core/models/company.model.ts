import { Entity } from './common.model';

/** Empresa del catálogo público (antes de iniciar sesión). */
export interface Company extends Entity {
  readonly nombre: string;
  readonly descripcion?: string;
  /** `schema_name` de la empresa (lo pide POST /users); aún no lo envía `systems/companies`. */
  readonly esquema?: string;
}

/** Empresa nueva de la plataforma (POST systems/add-company). */
export interface NewCompany {
  readonly nombre: string;
  readonly descripcion: string;
}
