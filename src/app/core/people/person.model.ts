/** Persona identificada por documento (`customer` del backend): inducciones, personas de una solicitud. */
export interface Person {
  readonly tipoDocumento: string;
  readonly numeroDocumento: string;
  readonly nombre: string;
  readonly apellidoPaterno: string;
  readonly apellidoMaterno: string;
}

/** Nombre completo de la persona. */
export function fullName(persona: Person): string {
  return [persona.nombre, persona.apellidoPaterno, persona.apellidoMaterno]
    .filter(Boolean)
    .join(' ');
}
