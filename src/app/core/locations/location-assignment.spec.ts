import { describe, expect, it } from 'vitest';
import { toLocationAssignment } from './location-assignment';

describe('toLocationAssignment', () => {
  it('lee la respuesta real de employees/{id}/locations', () => {
    expect(
      toLocationAssignment({
        location_employee_id: 1,
        location_id: 'ea3a8cb7',
        employee_id: 1,
        created_at: '2026-12-17T14:33:39.436Z',
        updated_at: null,
        location_name: 'Planta Piura',
      }),
    ).toEqual({ id: '1', locationId: 'ea3a8cb7', nombre: 'Planta Piura' });
  });

  it('lee la respuesta real de users/{id}/locations', () => {
    expect(
      toLocationAssignment({
        usuario_location_id: 2,
        usuario_id: '54ea8edc',
        location_id: '402743c9',
        created_at: '2026-12-17T21:35:29.204Z',
        updated_at: null,
      }),
    ).toEqual({ id: '2', locationId: '402743c9', nombre: '' });
  });

  it('lee la sede plana', () => {
    expect(
      toLocationAssignment({ user_location_id: 4, location_id: 'l1', location_name: 'Sede Lima' }),
    ).toEqual({ id: '4', locationId: 'l1', nombre: 'Sede Lima' });
  });

  it('lee la sede anidada en `location`', () => {
    expect(toLocationAssignment({ id: 9, location: { location_id: 'l2', name: 'Norte' } })).toEqual(
      { id: '9', locationId: 'l2', nombre: 'Norte' },
    );
  });

  it('deja vacío lo que no llega', () => {
    expect(toLocationAssignment(null)).toEqual({ id: '', locationId: '', nombre: '' });
  });
});
