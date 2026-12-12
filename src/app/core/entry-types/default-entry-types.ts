import { TRAY_PROFILE } from '@core/config/profiles';
import { EntryTypeConfig } from './entry-type.model';

/**
 * Configuración inicial de cada empresa: los 4 `type_entry` que acepta POST /entry-create con las secciones que exige
 * el backend (Contratista: proveedor y pedido; visitas: motivo). Documentos y motivos vienen del backend
 * (`mantainer/document-config`, `mantainer/reason`).
 */
export const DEFAULT_ENTRY_TYPES: readonly EntryTypeConfig[] = [
  {
    value: 'Contratista',
    label: 'Contratista',
    description: 'Servicios y trabajos',
    sections: { provider: 'required', order: 'required' },
    completedBy: TRAY_PROFILE.PROFILE_PROVIDER,
    requirements: [],
  },
  {
    value: 'Visita Técnica',
    label: 'Visita técnica',
    description: 'Zonas operativas o trabajos de riesgo bajo',
    sections: { provider: 'optional', motive: 'required' },
    completedBy: TRAY_PROFILE.PROFILE_RESPONSIBLE,
    requirements: [],
  },
  {
    value: 'Visita Administrativa',
    label: 'Visita administrativa',
    description: 'Zonas administrativas',
    sections: { provider: 'optional', motive: 'required' },
    completedBy: TRAY_PROFILE.PROFILE_RESPONSIBLE,
    requirements: [],
  },
  {
    value: 'Visita Transportista',
    label: 'Visita transportista',
    description: 'Conductores que transportan carga',
    sections: { provider: 'optional', motive: 'required' },
    completedBy: TRAY_PROFILE.PROFILE_RESPONSIBLE,
    requirements: [],
  },
];
