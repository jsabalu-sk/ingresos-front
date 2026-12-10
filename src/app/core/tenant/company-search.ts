import { Company } from '@core/models';

export const MIN_COMPANY_TERM_LENGTH = 3;

/** Pasa a minúsculas y quita tildes y espacios de los extremos. */
function normalize(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

/** Indica si el término tiene el mínimo de caracteres para buscar. */
export function isSearchableTerm(term: string): boolean {
  return term.trim().length >= MIN_COMPANY_TERM_LENGTH;
}

/** Filtra empresas por nombre, descripción o identificación. */
export function filterCompanies(companies: readonly Company[], term: string): readonly Company[] {
  if (!isSearchableTerm(term)) return [];
  const query = normalize(term);
  return companies.filter((c) =>
    [c.nombre, c.descripcion ?? '', c.id].some((v) => normalize(v).includes(query)),
  );
}
