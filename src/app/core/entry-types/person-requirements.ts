/** Requisitos de persona que conoce el sistema (`type_evaluation`). */
export const PERSON_REQUIREMENTS: readonly string[] = ['CAMO', 'SEGURO'];

/** Nombre legible de los requisitos de persona (`type_evaluation`). */
export const PERSON_REQUIREMENT_LABELS: Readonly<Record<string, string>> = {
  CAMO: 'Certificado de aptitud médica ocupacional (CAMO)',
};

/** Nombre de un requisito de persona; uno desconocido se muestra tal cual. */
export function personRequirementLabel(tipo: string): string {
  return PERSON_REQUIREMENT_LABELS[tipo.toUpperCase()] ?? (tipo || 'Requisito');
}
