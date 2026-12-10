import { describe, expect, it } from 'vitest';
import { toCreateLocationDto, toCreateOrganizationDto } from './location-mappers';

describe('location-mappers', () => {
  it('arma el cuerpo de POST /locations para una sociedad', () => {
    expect(toCreateOrganizationDto({ nombre: ' Grupo Andino S.A. ' })).toEqual({
      type: 'organization',
      organization: { name: 'Grupo Andino S.A.' },
    });
  });

  it('arma el cuerpo de POST /locations para una sede', () => {
    expect(toCreateLocationDto({ organizationId: 'o1', nombre: 'Planta Norte ' })).toEqual({
      type: 'location',
      location: { parent_organization_id: 'o1', name: 'Planta Norte' },
    });
  });
});
