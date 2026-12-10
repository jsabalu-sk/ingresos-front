import {
  EntryRequirement,
  EntrySection,
  EntryTypeConfig,
  SectionRule,
  requirementKey,
} from '@core/entry-types';
import { TrayProfile } from '@core/config/profiles';

/** Cómo se muestra una sección en "Nueva solicitud". */
export type SectionChoice = SectionRule | 'hidden';

export const SECTION_CHOICES: readonly { value: SectionChoice; label: string }[] = [
  { value: 'hidden', label: 'No se muestra' },
  { value: 'optional', label: 'Opcional' },
  { value: 'required', label: 'Obligatoria' },
];

/** Requisito tal como está en el formulario; `locked` = ya existía (su clave no se cambia). */
export interface RequirementFormValue {
  readonly key: string;
  readonly label: string;
  readonly category: string;
  readonly required: boolean;
  readonly templateUrl: string;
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

/** Clave final del requisito: la escrita o, si está vacía, la que sale del nombre. */
export function finalKey(requirement: Pick<RequirementFormValue, 'key' | 'label'>): string {
  return requirement.key.trim().toUpperCase() || requirementKey(requirement.label);
}

/** Claves repetidas entre los requisitos (dos documentos no pueden compartir `type_document`). */
export function duplicateKeys(requirements: readonly RequirementFormValue[]): readonly string[] {
  const keys = requirements.map(finalKey).filter(Boolean);
  return [...new Set(keys.filter((k, i) => keys.indexOf(k) !== i))];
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
      key: r.key,
      label: r.label,
      category: r.category,
      required: r.required,
      templateUrl: r.templateUrl ?? '',
      locked: true,
    })),
  };
}

/** Tipo a guardar: sin secciones ocultas, motivos limpios y sin repetir, claves calculadas. */
export function toEntryTypeConfig(value: string, form: EntryTypeFormValue): EntryTypeConfig {
  const sections: Partial<Record<EntrySection, SectionRule>> = {};
  for (const [section, choice] of Object.entries(form.sections) as [EntrySection, SectionChoice][]) {
    if (choice !== 'hidden') sections[section] = choice;
  }
  const motives = [...new Set(form.motives.map((m) => m.trim()).filter(Boolean))];
  const requirements = form.requirements.map((r): EntryRequirement => {
    const templateUrl = r.templateUrl.trim();
    return {
      key: finalKey(r),
      label: r.label.trim(),
      category: r.category,
      required: r.required,
      ...(templateUrl && { templateUrl }),
    };
  });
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
