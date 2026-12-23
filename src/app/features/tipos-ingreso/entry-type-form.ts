import {
  EntryRequirement,
  EntrySection,
  EntryTypeConfig,
  SectionRule,
  requirementNameKey,
} from '@core/entry-types';
import { TrayProfile } from '@core/config/profiles';
import { Id } from '@core/models';

/** Cómo se muestra una sección en "Nueva solicitud". */
export type SectionChoice = SectionRule | 'hidden';

export const SECTION_CHOICES: readonly { value: SectionChoice; label: string }[] = [
  { value: 'hidden', label: 'No se muestra' },
  { value: 'optional', label: 'Opcional' },
  { value: 'required', label: 'Obligatoria' },
];

/** Requisito tal como está en el formulario; `locked` = ya guardado en el backend (nombre y categoría no se editan). */
export interface RequirementFormValue {
  /** Id en el backend; null si aún no está guardado. */
  readonly id: Id | null;
  /** Nombre del documento (`type_document`). */
  readonly name: string;
  readonly category: string;
  readonly required: boolean;
  readonly locked: boolean;
}

export interface EntryTypeFormValue {
  readonly label: string;
  readonly description: string;
  readonly completedBy: TrayProfile;
  readonly sections: Readonly<Record<EntrySection, SectionChoice>>;
  readonly motives: readonly string[];
  readonly requirements: readonly RequirementFormValue[];
}

/** Nombres repetidos entre los requisitos (sin distinguir mayúsculas ni espacios de más). */
export function duplicateNames(requirements: readonly RequirementFormValue[]): readonly string[] {
  const names = requirements.map((r) => r.name.trim()).filter(Boolean);
  const keys = names.map(requirementNameKey);
  return [...new Set(names.filter((_, i) => keys.indexOf(keys[i]) !== i))];
}

/** Valores iniciales del formulario a partir del tipo guardado. */
export function toEntryTypeFormValue(type: EntryTypeConfig): EntryTypeFormValue {
  return {
    label: type.label,
    description: type.description,
    completedBy: type.completedBy,
    sections: {
      provider: type.sections.provider ?? 'hidden',
      order: type.sections.order ?? 'hidden',
      motive: type.sections.motive ?? 'hidden',
    },
    motives: type.motives ?? [],
    requirements: type.requirements.map((r) => ({
      id: r.id ?? null,
      name: r.name,
      category: r.category,
      required: r.required,
      locked: true,
    })),
  };
}

/** Tipo a guardar: sin secciones ocultas, motivos y nombres de documentos limpios. */
export function toEntryTypeConfig(value: string, form: EntryTypeFormValue): EntryTypeConfig {
  const sections: Partial<Record<EntrySection, SectionRule>> = {};
  for (const [section, choice] of Object.entries(form.sections) as [EntrySection, SectionChoice][]) {
    if (choice !== 'hidden') sections[section] = choice;
  }
  const motives = [...new Set(form.motives.map((m) => m.trim()).filter(Boolean))];
  const requirements = form.requirements.map(
    (r): EntryRequirement => ({
      ...(r.id !== null && { id: r.id }),
      name: r.name.trim(),
      category: r.category,
      required: r.required,
    }),
  );
  return {
    value,
    label: form.label.trim(),
    description: form.description.trim(),
    sections,
    completedBy: form.completedBy,
    ...(sections.motive && { motives }),
    requirements,
  };
}
