/** Nombre legible de los requisitos de persona (`type_evaluation`). */
export const PERSON_REQUIREMENT_LABELS: Readonly<Record<string, string>> = {
  CAMO: 'Certificado de aptitud médica ocupacional (CAMO)',
};

/** Requisito de inducción: se crea y se aprueba en el módulo Inducciones; en la solicitud solo se consulta. */
export function isInductionRequirement(tipo: string): boolean {
  return /^indu(cci[oó]n|ction)/i.test(tipo.trim());
}

/** Nombre de un requisito de persona; uno desconocido se muestra tal cual. */
export function personRequirementLabel(tipo: string): string {
  if (isInductionRequirement(tipo)) return 'Inducción';
  return PERSON_REQUIREMENT_LABELS[tipo.toUpperCase()] ?? (tipo || 'Requisito');
}
