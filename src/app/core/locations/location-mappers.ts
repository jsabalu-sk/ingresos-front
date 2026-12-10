import { asJson, text } from '@core/data/json-utils';
import { Location, NewLocation, NewOrganization, Organization } from './location.model';

// GET /locations/organization → { organization_id, company_name, is_active, created_at, updated_at }
export function toOrganization(dto: unknown): Organization {
  const data = asJson(dto);
  return {
    id: text(data['organization_id']) ?? '',
    nombre: text(data['company_name'] ?? data['name'] ?? data['organization_name']) ?? '',
  };
}

// GET /locations/location → { location_id, location_name, organization_id, organization_name }
export function toLocation(dto: unknown): Location {
  const data = asJson(dto);
  return {
    id: text(data['location_id']) ?? '',
    nombre: text(data['location_name'] ?? data['name']) ?? '',
    organizationId: text(data['organization_id'] ?? data['parent_organization_id']) ?? '',
  };
}

/** Cuerpo de POST /locations (CreateLocationDto): `type` dice cuál de los dos objetos se usa. */
export type CreateLocationDto =
  | { readonly type: 'organization'; readonly organization: { readonly name: string } }
  | {
      readonly type: 'location';
      readonly location: { readonly parent_organization_id: string; readonly name: string };
    };

export function toCreateOrganizationDto(organization: NewOrganization): CreateLocationDto {
  return { type: 'organization', organization: { name: organization.nombre.trim() } };
}

export function toCreateLocationDto(location: NewLocation): CreateLocationDto {
  return {
    type: 'location',
    location: { parent_organization_id: location.organizationId, name: location.nombre.trim() },
  };
}
