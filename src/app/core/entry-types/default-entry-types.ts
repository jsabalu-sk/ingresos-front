import { TRAY_PROFILE } from '@core/config/profiles';
import {
  DOCUMENT_CATEGORY,
  EntryRequirement,
  EntryTypeConfig,
  MOTIVE_OTHER,
} from './entry-type.model';

const SMA = DOCUMENT_CATEGORY.SMA;
const GESTOR = DOCUMENT_CATEGORY.GESTOR;

/**
 * SCTR Salud y SCTR Pensión: los revisa el Gestor. `POLIZA_SCTR` se conserva como clave del SCTR Salud porque ya hay
 * documentos cargados con ella.
 */
const SCTR: readonly EntryRequirement[] = [
  { key: 'POLIZA_SCTR', label: 'SCTR Salud', category: GESTOR, required: true },
  { key: 'SCTR_PENSION', label: 'SCTR Pensión', category: GESTOR, required: true },
];

/**
 * Configuración inicial de cada empresa: los 4 `type_entry` que acepta POST /entry-create con las secciones que exige
 * el backend (Contratista: proveedor y pedido; visitas: motivo). Motivos tomados de MFINGRESOS.
 */
export const DEFAULT_ENTRY_TYPES: readonly EntryTypeConfig[] = [
  {
    value: 'Contratista',
    label: 'Contratista',
    description: 'Servicios y trabajos',
    sections: { provider: 'required', order: 'required' },
    completedBy: TRAY_PROFILE.PROFILE_PROVIDER,
    requirements: [
      { key: 'PLAN_TRABAJO', label: 'Plan de trabajo', category: SMA, required: true },
      ...SCTR,
      { key: 'SEGURO_VIDA_LEY', label: 'Seguro Vida Ley', category: GESTOR, required: true },
      { key: 'MATRIZ_IPERC', label: 'Matriz IPERC', category: SMA, required: true },
      {
        key: 'PROCEDIMIENTO',
        label: 'Procedimiento de trabajo seguro',
        category: SMA,
        required: false,
      },
    ],
  },
  {
    value: 'Visita Técnica',
    label: 'Visita técnica',
    description: 'Zonas operativas o trabajos de riesgo bajo',
    sections: { provider: 'optional', motive: 'required' },
    completedBy: TRAY_PROFILE.PROFILE_RESPONSIBLE,
    motives: [
      'Cajero',
      'Instalación de equipos',
      'Diagnóstico técnico',
      'Soporte técnico',
      'Cotización',
      MOTIVE_OTHER,
    ],
    requirements: SCTR,
  },
  {
    value: 'Visita Administrativa',
    label: 'Visita administrativa',
    description: 'Zonas administrativas',
    sections: { provider: 'optional', motive: 'required' },
    completedBy: TRAY_PROFILE.PROFILE_RESPONSIBLE,
    motives: ['Reunión laboral', 'Charla laboral', 'Proceso de selección', MOTIVE_OTHER],
    requirements: SCTR,
  },
  {
    value: 'Visita Transportista',
    label: 'Visita transportista',
    description: 'Conductores que transportan carga',
    sections: { provider: 'optional', motive: 'required' },
    completedBy: TRAY_PROFILE.PROFILE_RESPONSIBLE,
    motives: ['Entrega de mercancía', 'Recojo de mercancía', 'Traslado de carga', MOTIVE_OTHER],
    requirements: SCTR,
  },
];
