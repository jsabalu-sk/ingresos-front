import { TRAY_PROFILE, TrayProfile } from '@core/config/profiles';
import { Id } from '@core/models';

/** Si una sección del formulario es obligatoria u opcional; si no aparece en el tipo, se oculta. */
export type SectionRule = 'required' | 'optional';

export type EntrySection = 'provider' | 'order' | 'motive';

/** Documento que pide un tipo de ingreso (P-09 Requisitos). */
export interface EntryRequirement {
  /** Id en el backend (`mantainer/document-config`); sin id aún no está guardado allí. */
  readonly id?: Id;
  /** Posición guardada en el backend (`order_index`, desde 1), si la envía. */
  readonly order?: number;
  /** Nombre del documento: se envía y se recibe como `type_document` (con él se reconoce el documento cargado). */
  readonly name: string;
  /** Valor de `category` (área que lo revisa, ej. SMA). */
  readonly category: string;
  readonly required: boolean;
}

/** Tipo de ingreso de la empresa: secciones al crear, quién completa, motivos y requisitos. */
export interface EntryTypeConfig {
  /** Valor exacto que espera el backend en `type_entry` (no se edita). */
  readonly value: string;
  readonly label: string;
  readonly description: string;
  readonly sections: Readonly<Partial<Record<EntrySection, SectionRule>>>;
  /** Perfil que carga los requisitos y las personas; el otro solo consulta. */
  readonly completedBy: TrayProfile;
  /** Motivos que se pueden elegir (se envían como `motive_description`); vienen del backend. */
  readonly motives?: readonly string[];
  readonly requirements: readonly EntryRequirement[];
}

/** Motivo que exige escribir el detalle. */
export const MOTIVE_OTHER = 'Otros';

/** Valores de `category` de los documentos. */
export const DOCUMENT_CATEGORY = {
  SMA: 'SMA',
  GESTOR: 'GESTOR',
  GENERAL: 'DOCUMENTO',
} as const;

/** Secciones de "Nueva solicitud" que se configuran por tipo. */
export const ENTRY_SECTIONS: readonly { value: EntrySection; label: string }[] = [
  { value: 'provider', label: 'Proveedor' },
  { value: 'order', label: 'Pedido' },
  { value: 'motive', label: 'Motivo' },
];

/** Perfiles que pueden completar una solicitud. */
export const COMPLETED_BY_OPTIONS: readonly { value: TrayProfile; label: string }[] = [
  { value: TRAY_PROFILE.PROFILE_PROVIDER, label: 'Proveedor' },
  { value: TRAY_PROFILE.PROFILE_RESPONSIBLE, label: 'Responsable' },
];

/** Categorías que se pueden elegir para un requisito (quién lo revisa). */
export const REQUIREMENT_CATEGORIES: readonly { value: string; label: string }[] = [
  { value: DOCUMENT_CATEGORY.GESTOR, label: 'Gestor' },
  { value: DOCUMENT_CATEGORY.SMA, label: 'Seguridad (SMA)' },
];
