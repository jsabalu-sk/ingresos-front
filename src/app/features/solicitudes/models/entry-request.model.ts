import { Id, IsoDateString } from '@core/models';
import { DocumentTypeRule } from '@core/people';

export type { StatusColor, StatusView } from '@core/entries';
export { ENTRY_STATUS_VIEW, entryStatusView } from '@core/entries';
export type {
  EntryRequirement,
  EntrySection,
  EntryTypeConfig,
  SectionRule,
} from '@core/entry-types/entry-type.model';
export { DOCUMENT_CATEGORY, MOTIVE_OTHER } from '@core/entry-types/entry-type.model';

/** Tipos de documento del proveedor con su formato. */
export const PROVIDER_DOCUMENT_TYPES: readonly DocumentTypeRule[] = [
  {
    value: 'RUC',
    label: 'RUC',
    pattern: /^\d{11}$/,
    hint: '11 dígitos',
    maxLength: 11,
    numeric: true,
  },
  {
    value: 'DNI',
    label: 'DNI',
    pattern: /^\d{8}$/,
    hint: '8 dígitos',
    maxLength: 8,
    numeric: true,
  },
  {
    value: 'CE',
    label: 'Carnet de extranjería',
    pattern: /^[A-Za-z0-9]{9,12}$/,
    hint: '9 a 12 letras o dígitos',
    maxLength: 12,
    numeric: false,
  },
];

export const CURRENCIES = ['PEN', 'USD'] as const;

export type { Location, Organization } from '@core/locations';

export interface Responsible {
  readonly id: Id;
  readonly nombre: string;
  readonly email: string;
}

export interface EntryProvider {
  readonly nombre: string;
  readonly tipoDocumento: string;
  readonly numeroDocumento: string;
}

export interface EntryOrder {
  readonly numero: string;
  readonly descripcion: string;
  readonly moneda: string;
  readonly monto: number;
  readonly contrato: string;
}

export interface EntryMotive {
  readonly descripcion: string;
  readonly detalle: string;
}

export interface NewEntryRequest {
  readonly tipo: string;
  readonly sedeId: Id;
  readonly inicio: IsoDateString;
  readonly fin: IsoDateString;
  readonly responsableId: Id;
  /** Las personas de la solicitud necesitan inducción. */
  readonly requiereInduccion: boolean;
  readonly proveedor?: EntryProvider;
  readonly pedido?: EntryOrder;
  readonly motivo?: EntryMotive;
}

/** Respuesta de la creación: el backend devuelve el id de la solicitud y su número (no el id de bandeja). */
export interface CreatedEntryRequest {
  readonly id: Id;
  readonly numero: string;
  /** Id de bandeja para abrir el detalle; hoy el backend no lo envía. */
  readonly trayId?: Id;
}

/** Fila de la bandeja (GET /entry-trays/list). Los campos que el backend no envía quedan en null. */
export interface EntryTray {
  /** entry_tray_id: cada perfil tiene su propio id de bandeja para la misma solicitud. */
  readonly id: Id;
  readonly numero: string;
  readonly tipo: string;
  readonly sede: string | null;
  readonly proveedor: string | null;
  readonly responsable: string | null;
  readonly pedido: string | null;
  readonly inicio: IsoDateString | null;
  readonly fin: IsoDateString | null;
  /** Estado tal como lo envía el backend (ej. PENDING). */
  readonly estado: string;
}

/** Página y filtros de una lista de solicitudes. */
export interface EntryListQuery {
  readonly page: number;
  readonly limit: number;
  readonly orderNumber?: string;
  readonly providerDocument?: string;
}

/** Lista de la bandeja de un perfil. */
export interface EntryTrayQuery extends EntryListQuery {
  readonly profile: string;
}

/** Qué puede hacer el perfil en su bandeja (`tray_type`): ver, cargar documentos o aprobar. */
export type TrayType = 'viewer' | 'uploader' | 'approver';

/** Detalle de una solicitud vista desde una bandeja (GET /entry-trays/info). */
export interface EntryRequestDetail {
  readonly trayId: Id;
  readonly requestId: Id;
  readonly numero: string;
  readonly tipo: string;
  readonly estado: string;
  /** Perfil dueño de la bandeja (`tray_profile`). */
  readonly perfil: string;
  readonly trayType: TrayType | string;
  /** Ubicación completa tal como llega ("Sociedad - Sede"). */
  readonly ubicacion: string | null;
  readonly sociedad: string | null;
  readonly sede: string | null;
  readonly responsable: string | null;
  readonly inicio: IsoDateString | null;
  readonly fin: IsoDateString | null;
  readonly solicitada: IsoDateString | null;
  readonly proveedor: EntryProvider | null;
  readonly pedido: EntryOrder | null;
  readonly motivo: EntryMotive | null;
}
