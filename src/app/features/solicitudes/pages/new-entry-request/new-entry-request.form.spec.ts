import { FormBuilder } from '@angular/forms';
import { TRAY_PROFILE } from '@core/config/profiles';
import { EntryTypeConfig, MOTIVE_OTHER } from '../../models';
import {
  EntryRequestForm,
  FindEntryType,
  buildEntryRequestForm,
  resetEntryRequestForm,
  revalidateSections,
  toEntryRequest,
} from './new-entry-request.form';

const type = (value: string, sections: EntryTypeConfig['sections']): EntryTypeConfig => ({
  value,
  label: value,
  description: '',
  sections,
  completedBy: TRAY_PROFILE.PROFILE_RESPONSIBLE,
  requirements: [],
});

const TYPES = [
  type('Contratista', { provider: 'required', order: 'required' }),
  type('Visita Técnica', { provider: 'optional', motive: 'required' }),
];
const findType: FindEntryType = (value) => TYPES.find((t) => t.value === value);

function newForm(tipo: string): EntryRequestForm {
  const form = buildEntryRequestForm(new FormBuilder().nonNullable, { currency: 'PEN', findType });
  form.controls.ubicacion.controls.sede.enable();
  form.patchValue({
    tipo,
    ubicacion: {
      sociedad: 'org-1',
      sede: 'sede-1',
      inicio: '2026-12-20',
      fin: '2026-12-21',
      responsable: 'user-1',
    },
  });
  revalidateSections(form);
  return form;
}

describe('formulario de nueva solicitud', () => {
  it('Contratista exige proveedor y pedido', () => {
    const form = newForm('Contratista');
    expect(form.controls.provider.controls.nombre.hasError('required')).toBe(true);
    expect(form.controls.order.controls.numero.hasError('required')).toBe(true);
    expect(form.controls.motive.valid).toBe(true);
  });

  it('en una visita el proveedor es opcional hasta que se escribe algo', () => {
    const form = newForm('Visita Técnica');
    expect(form.controls.provider.valid).toBe(true);

    form.controls.provider.controls.nombre.setValue('ACME');
    revalidateSections(form);
    expect(form.controls.provider.controls.numeroDocumento.hasError('required')).toBe(true);
  });

  it('el detalle del motivo solo es obligatorio con "Otros"', () => {
    const form = newForm('Visita Técnica');
    form.controls.motive.controls.descripcion.setValue(MOTIVE_OTHER);
    revalidateSections(form);
    expect(form.controls.motive.controls.detalle.hasError('required')).toBe(true);
  });

  it('marca el rango de fechas invertido', () => {
    const form = newForm('Visita Técnica');
    form.controls.ubicacion.patchValue({ inicio: '2026-12-21', fin: '2026-12-20' });
    expect(form.controls.ubicacion.hasError('dateRange')).toBe(true);
  });

  it('el cuerpo solo lleva las secciones que se envían', () => {
    const form = newForm('Visita Técnica');
    form.controls.motive.patchValue({ descripcion: 'Reunión', detalle: 'no se envía' });

    const body = toEntryRequest(form, findType);
    expect(body.sedeId).toBe('sede-1');
    expect(body.inicio).toBe('2026-12-20T00:00:00.000Z');
    expect(body.proveedor).toBeUndefined();
    expect(body.pedido).toBeUndefined();
    expect(body.motivo).toEqual({ descripcion: 'Reunión', detalle: '' });
  });

  it('requiere inducción: desmarcado por defecto, se envía al marcarlo y se limpia al reiniciar', () => {
    const form = newForm('Visita Técnica');
    expect(toEntryRequest(form, findType).requiereInduccion).toBe(false);

    form.controls.requiereInduccion.setValue(true);
    expect(toEntryRequest(form, findType).requiereInduccion).toBe(true);

    resetEntryRequestForm(form);
    expect(form.controls.requiereInduccion.value).toBe(false);
  });
});
