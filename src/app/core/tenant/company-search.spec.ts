import { Company } from '@core/models';
import { filterCompanies, isSearchableTerm } from './company-search';

const COMPANIES: readonly Company[] = [
  { id: '2', nombre: 'RRN CONSULTING', descripcion: 'Empresa de desarrollo' },
  { id: '20123456789', nombre: 'Compañía Andina', descripcion: 'Sede principal' },
];

describe('filterCompanies', () => {
  it('no busca con menos de 3 caracteres', () => {
    expect(isSearchableTerm('  rr ')).toBe(false);
    expect(filterCompanies(COMPANIES, 'rr')).toEqual([]);
  });

  it('ignora mayúsculas, tildes y espacios', () => {
    expect(filterCompanies(COMPANIES, '  rrn consul ')).toEqual([COMPANIES[0]]);
    expect(filterCompanies(COMPANIES, 'COMPANIA')).toEqual([COMPANIES[1]]);
  });

  it('busca también por descripción e identificación', () => {
    expect(filterCompanies(COMPANIES, 'desarrollo')).toEqual([COMPANIES[0]]);
    expect(filterCompanies(COMPANIES, '201234')).toEqual([COMPANIES[1]]);
  });
});
