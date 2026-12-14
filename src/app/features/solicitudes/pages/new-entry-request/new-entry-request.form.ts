import {
  AbstractControl,
  FormGroup,
  NonNullableFormBuilder,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { documentNumber } from '@shared/forms/validators';
import {
  EntrySection,
  EntryTypeConfig,
  MOTIVE_OTHER,
  NewEntryRequest,
  PROVIDER_DOCUMENT_TYPES,
} from '../../models';

/** Busca la configuración de un tipo de ingreso por su valor (EntryTypeCatalog.find). */
export type FindEntryType = (value: string | null | undefined) => EntryTypeConfig | undefined;

/** Secciones que dependen del tipo de ingreso. */
export const ENTRY_SECTIONS: readonly EntrySection[] = ['provider', 'order', 'motive'];

/** Campos que no cuentan para decidir si una sección opcional tiene datos (tienen valor por defecto). */
const IGNORED_FIELDS: Readonly<Record<EntrySection, readonly string[]>> = {
  provider: ['tipoDocumento'],
  order: ['moneda'],
  motive: [],
};

const isFilled = (value: unknown): boolean =>
  value !== null && value !== undefined && String(value).trim() !== '';

/** Error con mensaje propio (lo muestra controlError). */
const message = (text: string): ValidationErrors => ({ message: text });

/** El fin no puede ser anterior al inicio (yyyy-MM-dd, se comparan como texto; mismo día permitido). */
export const dateRangeValidator: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const inicio = group.get('inicio')?.value as string;
  const fin = group.get('fin')?.value as string;
  if (!inicio || !fin) return null;
  return fin >= inicio ? null : { dateRange: true };
};

export const positiveAmount: ValidatorFn = (control: AbstractControl): ValidationErrors | null =>
  control.value === null || control.value === '' || Number(control.value) > 0
    ? null
    : message('Debe ser mayor que 0.');

/** Fecha yyyy-MM-dd a ISO sin hora (medianoche UTC, igual a como la muestra FormatService.date). */
export function toIsoDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toISOString();
}

/** Una sección se envía si está visible y es obligatoria, o es opcional y tiene datos. */
export function sectionSends(
  form: AbstractControl | undefined,
  section: EntrySection,
  findType: FindEntryType,
): boolean {
  const rule = findType(form?.get('tipo')?.value as string | undefined)?.sections[section];
  if (rule === 'required') return true;
  if (rule !== 'optional') return false;
  const group = form?.get(section) as FormGroup | null | undefined;
  const value = (group?.getRawValue() ?? {}) as Record<string, unknown>;
  return Object.entries(value).some(
    ([key, v]) => !IGNORED_FIELDS[section].includes(key) && isFilled(v),
  );
}

/** Formulario de la nueva solicitud; las secciones son obligatorias solo si el tipo elegido las envía. */
export function buildEntryRequestForm(
  fb: NonNullableFormBuilder,
  options: { readonly currency: string; readonly findType: FindEntryType },
) {
  // Los validadores leen el formulario; mientras se construye todavía no existe (ninguna sección se envía).
  const ref: { form?: AbstractControl } = {};
  const sends = (section: EntrySection) => sectionSends(ref.form, section, options.findType);
  const requiredWhen =
    (section: EntrySection): ValidatorFn =>
    (control) =>
      sends(section) ? Validators.required(control) : null;
  const motiveIsOther = () =>
    sends('motive') && ref.form?.get('motive.descripcion')?.value === MOTIVE_OTHER;

  const group = fb.group({
    tipo: ['', Validators.required],
    ubicacion: fb.group(
      {
        sociedad: ['', Validators.required],
        sede: [{ value: '', disabled: true }, Validators.required],
        inicio: ['', Validators.required],
        fin: ['', Validators.required],
        responsable: ['', Validators.required],
      },
      { validators: dateRangeValidator },
    ),
    provider: fb.group({
      tipoDocumento: [PROVIDER_DOCUMENT_TYPES[0].value],
      numeroDocumento: ['', [requiredWhen('provider'), documentNumber(PROVIDER_DOCUMENT_TYPES)]],
      nombre: ['', requiredWhen('provider')],
    }),
    order: fb.group({
      numero: ['', requiredWhen('order')],
      descripcion: ['', requiredWhen('order')],
      moneda: [options.currency],
      monto: [null as number | null, [requiredWhen('order'), positiveAmount]],
      contrato: ['', requiredWhen('order')],
    }),
    motive: fb.group({
      descripcion: ['', requiredWhen('motive')],
      detalle: ['', (c: AbstractControl) => (motiveIsOther() ? Validators.required(c) : null)],
    }),
  });
  ref.form = group;
  return group;
}

export type EntryRequestForm = ReturnType<typeof buildEntryRequestForm>;

/** Vuelve a validar las secciones (cambian de obligatorias a opcionales según el tipo y lo escrito). */
export function revalidateSections(form: EntryRequestForm): void {
  for (const section of ENTRY_SECTIONS) {
    const group = form.controls[section] as FormGroup;
    Object.values(group.controls).forEach((c) => c.updateValueAndValidity({ emitEvent: false }));
    group.updateValueAndValidity({ emitEvent: false });
  }
}

/** Deja el formulario como al entrar, conservando el responsable y la moneda elegidos. */
export function resetEntryRequestForm(form: EntryRequestForm): void {
  const responsable = form.controls.ubicacion.controls.responsable.value;
  const moneda = form.controls.order.controls.moneda.value;
  form.reset();
  form.controls.ubicacion.controls.responsable.setValue(responsable);
  form.controls.order.controls.moneda.setValue(moneda);
  form.markAsPristine();
}

/** Cuerpo de POST entry-create: solo con las secciones que se envían. */
export function toEntryRequest(form: EntryRequestForm, findType: FindEntryType): NewEntryRequest {
  const sends = (section: EntrySection) => sectionSends(form, section, findType);
  const { tipo, ubicacion, provider, order, motive } = form.getRawValue();
  return {
    tipo,
    sedeId: ubicacion.sede,
    inicio: toIsoDate(ubicacion.inicio),
    fin: toIsoDate(ubicacion.fin),
    responsableId: ubicacion.responsable,
    ...(sends('provider') && { proveedor: provider }),
    ...(sends('order') && { pedido: { ...order, monto: Number(order.monto) } }),
    ...(sends('motive') && {
      motivo: { ...motive, detalle: motive.descripcion === MOTIVE_OTHER ? motive.detalle : '' },
    }),
  };
}
