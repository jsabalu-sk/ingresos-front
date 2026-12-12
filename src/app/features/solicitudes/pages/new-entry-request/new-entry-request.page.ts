import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormGroup,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from '@core/auth/auth.service';
import { APP_PATHS } from '@core/config/app-paths';
import { MODAL_TEXTS } from '@core/config/modal-texts';
import { EntryTypeCatalog } from '@core/entry-types/entry-type-catalog.service';
import { ApiError } from '@core/models';
import { ToastService } from '@core/services/toast.service';
import { TenantService } from '@core/tenant/tenant.service';
import { tenantResource } from '@core/tenant/tenant-resource';
import { controlError } from '@shared/forms/form-errors';
import { documentNumber } from '@shared/forms/validators';
import {
  BreadcrumbComponent,
  ButtonComponent,
  FormFieldComponent,
  IconComponent,
  ModalComponent,
  PageTitleComponent,
  SelectComponent,
  toSelectOptions,
} from '@shared/ui';
import { EntryCatalogRepository } from '../../data/entry-catalog.repository';
import { EntryRequestRepository } from '../../data/entry-request.repository';
import {
  CURRENCIES,
  CreatedEntryRequest,
  EntrySection,
  MOTIVE_OTHER,
  NewEntryRequest,
  PROVIDER_DOCUMENT_TYPES,
  SectionRule,
} from '../../models/entry-request.model';

const isFilled = (value: unknown): boolean =>
  value !== null && value !== undefined && String(value).trim() !== '';

/** Error con mensaje propio (lo muestra controlError). */
const message = (text: string): ValidationErrors => ({ message: text });

/** El fin no puede ser anterior al inicio (yyyy-MM-dd, se comparan como texto; mismo día permitido). */
const dateRangeValidator: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const inicio = group.get('inicio')?.value as string;
  const fin = group.get('fin')?.value as string;
  if (!inicio || !fin) return null;
  return fin >= inicio ? null : { dateRange: true };
};

/** Fecha yyyy-MM-dd a ISO sin hora (medianoche UTC, igual a como la muestra FormatService.date). */
function toIsoDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toISOString();
}

const positiveAmount: ValidatorFn = (control: AbstractControl): ValidationErrors | null =>
  control.value === null || control.value === '' || Number(control.value) > 0
    ? null
    : message('Debe ser mayor que 0.');

@Component({
  selector: 'app-new-entry-request-page',
  imports: [
    ReactiveFormsModule,
    BreadcrumbComponent,
    PageTitleComponent,
    FormFieldComponent,
    ButtonComponent,
    ModalComponent,
    IconComponent,
    SelectComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
  templateUrl: './new-entry-request.page.html',
})
export class NewEntryRequestPage {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly catalogs = inject(EntryCatalogRepository);
  private readonly requests = inject(EntryRequestRepository);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly injector = inject(Injector);

  protected readonly breadcrumb = [
    { label: 'Solicitudes', route: APP_PATHS.requestInbox },
    { label: 'Nueva solicitud' },
  ];
  private readonly entryTypeCatalog = inject(EntryTypeCatalog);
  protected readonly entryTypes = this.entryTypeCatalog.types;
  protected readonly documentTypes = PROVIDER_DOCUMENT_TYPES;
  protected readonly currencies = toSelectOptions(CURRENCIES, (c) => c, (c) => c);

  protected readonly saving = signal(false);
  protected readonly modals = MODAL_TEXTS;
  protected readonly confirmCancel = signal(false);
  protected readonly serverError = signal<string | null>(null);
  /** Solicitud recién creada: abre el modal "Solicitud creada" (P-04). */
  protected readonly created = signal<CreatedEntryRequest | null>(null);
  protected readonly paths = APP_PATHS;
  protected readonly submitted = signal(false);

  protected readonly form = this.fb.group({
    tipo: ['', Validators.required],
    ubicacion: this.fb.group(
      {
        sociedad: ['', Validators.required],
        sede: [{ value: '', disabled: true }, Validators.required],
        inicio: ['', Validators.required],
        fin: ['', Validators.required],
        responsable: ['', Validators.required],
      },
      { validators: dateRangeValidator },
    ),
    provider: this.fb.group({
      tipoDocumento: [PROVIDER_DOCUMENT_TYPES[0].value],
      numeroDocumento: [
        '',
        [this.requiredWhen('provider'), documentNumber(PROVIDER_DOCUMENT_TYPES)],
      ],
      nombre: ['', this.requiredWhen('provider')],
    }),
    order: this.fb.group({
      numero: ['', this.requiredWhen('order')],
      descripcion: ['', this.requiredWhen('order')],
      moneda: [inject(TenantService).currency() as string],
      monto: [null as number | null, [this.requiredWhen('order'), positiveAmount]],
      contrato: ['', this.requiredWhen('order')],
    }),
    motive: this.fb.group({
      descripcion: ['', this.requiredWhen('motive')],
      detalle: ['', (c: AbstractControl) => (this.motiveIsOther() ? Validators.required(c) : null)],
    }),
  });

  private readonly tipo = toSignal(this.form.controls.tipo.valueChanges, {
    initialValue: this.form.controls.tipo.value,
  });
  private readonly sociedad = toSignal(
    this.form.controls.ubicacion.controls.sociedad.valueChanges,
    { initialValue: '' },
  );
  protected readonly config = computed(() => this.entryTypeCatalog.find(this.tipo()));
  /** Motivos del tipo elegido (solo si muestra la sección Motivo). */
  private readonly motivesResource = tenantResource({
    params: () => {
      const config = this.config();
      return config?.sections.motive ? config.value : undefined;
    },
    stream: (tipo) => this.entryTypeCatalog.motives(tipo),
  });
  protected readonly motives = computed(() => this.motivesResource.value() ?? []);
  protected readonly motiveOptions = computed(() => toSelectOptions(this.motives(), (m) => m, (m) => m));
  private readonly motivo = toSignal(this.form.controls.motive.controls.descripcion.valueChanges, {
    initialValue: '',
  });
  /** El detalle del motivo solo se pide cuando el motivo es "Otros". */
  protected readonly showMotiveDetail = computed(() => this.motivo() === MOTIVE_OTHER);

  private readonly catalogResource = tenantResource({
    stream: () =>
      forkJoin({
        organizations: this.catalogs.organizations(),
        locations: this.catalogs.locations(),
        responsibles: this.catalogs.responsibles(),
      }),
  });
  protected readonly loadingCatalogs = computed(() => this.catalogResource.isLoading());
  protected readonly catalogError = computed(() =>
    this.catalogResource.error() ? 'No se pudieron cargar las listas.' : null,
  );
  protected readonly organizations = computed(
    () => this.catalogResource.value()?.organizations ?? [],
  );
  protected readonly responsibles = computed(
    () => this.catalogResource.value()?.responsibles ?? [],
  );
  protected readonly locations = computed(() =>
    (this.catalogResource.value()?.locations ?? []).filter(
      (l) => l.organizationId === this.sociedad(),
    ),
  );
  protected readonly organizationOptions = computed(() =>
    toSelectOptions(this.organizations(), (o) => o.id, (o) => o.nombre),
  );
  protected readonly locationOptions = computed(() =>
    toSelectOptions(this.locations(), (l) => l.id, (l) => l.nombre),
  );
  protected readonly responsibleOptions = computed(() =>
    toSelectOptions(this.responsibles(), (r) => r.id, (r) => `${r.nombre} · ${r.email}`),
  );

  constructor() {
    const { sociedad, sede, responsable } = this.form.controls.ubicacion.controls;

    // La sede depende de la sociedad: se limpia al cambiarla y se habilita solo con una sociedad elegida.
    sociedad.valueChanges.subscribe((value) => {
      sede.reset('');
      if (value) sede.enable();
      else sede.disable();
    });

    // Cada tipo tiene sus propios motivos: al cambiar el tipo se limpia el motivo elegido.
    this.form.controls.tipo.valueChanges.subscribe(() => this.form.controls.motive.reset());

    // Las secciones se vuelven a validar cuando cambia el tipo o lo escrito en ellas.
    this.form.valueChanges.subscribe(() => {
      for (const section of ['provider', 'order', 'motive'] as const) {
        const group = this.form.controls[section] as FormGroup;
        Object.values(group.controls).forEach((c) =>
          c.updateValueAndValidity({ emitEvent: false }),
        );
        group.updateValueAndValidity({ emitEvent: false });
      }
    });

    // Elige el primer tipo de ingreso cuando llega la configuración de la empresa.
    effect(() => {
      const first = this.entryTypes()[0];
      const tipo = this.form.controls.tipo;
      if (first && !this.entryTypeCatalog.find(tipo.value)) tipo.setValue(first.value);
    });

    // Preselecciona al usuario en sesión si está en la lista de responsables.
    effect(() => {
      const email = this.auth.user()?.email?.toLowerCase();
      const match = this.responsibles().find((r) => r.email.toLowerCase() === email);
      if (match && !responsable.value && !responsable.dirty) responsable.setValue(match.id);
    });
  }

  /** Regla de la sección para el tipo elegido, o undefined si está oculta. */
  protected rule(section: EntrySection): SectionRule | undefined {
    return this.config()?.sections[section];
  }

  /** Devuelve el mensaje de error del campo, o null si no debe mostrarse. */
  protected fieldError(path: string): string | null {
    const control = this.form.get(path);
    if (
      path === 'ubicacion.fin' &&
      !control?.errors &&
      this.form.controls.ubicacion.hasError('dateRange')
    ) {
      return this.submitted() || control?.touched
        ? 'La fecha de fin no puede ser anterior a la de inicio.'
        : null;
    }
    return controlError(control, this.submitted());
  }

  protected retryCatalogs(): void {
    this.catalogResource.reload();
  }

  protected cancel(): void {
    if (this.form.dirty) this.confirmCancel.set(true);
    else this.leave();
  }

  protected leave(): void {
    this.confirmCancel.set(false);
    void this.router.navigateByUrl(APP_PATHS.requestInbox);
  }

  /** Cierra el modal de éxito y va a la ruta indicada. */
  protected goTo(url: string): void {
    this.created.set(null);
    void this.router.navigateByUrl(url);
  }

  /** Deja el formulario como al entrar, listo para otra solicitud. */
  private resetForm(): void {
    const responsable = this.form.controls.ubicacion.controls.responsable.value;
    const moneda = this.form.controls.order.controls.moneda.value;
    this.form.reset();
    this.form.controls.ubicacion.controls.responsable.setValue(responsable);
    this.form.controls.order.controls.moneda.setValue(moneda);
    this.form.markAsPristine();
  }

  /** Valida, crea la solicitud y muestra el resultado. */
  protected submit(): void {
    this.submitted.set(true);
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) {
      this.scrollToFirstError();
      return;
    }

    this.saving.set(true);
    this.serverError.set(null);
    this.requests.create(this.toRequest()).subscribe({
      next: (created) => {
        this.saving.set(false);
        this.submitted.set(false);
        this.resetForm();
        this.created.set(created);
      },
      error: (error: ApiError) => {
        this.saving.set(false);
        this.serverError.set(error.status === 400 ? error.message : null);
        this.toast.error('No se pudo crear la solicitud. Inténtalo de nuevo.');
      },
    });
  }

  /** Si el motivo elegido es "Otros" y la sección se envía. */
  private motiveIsOther(): boolean {
    return (
      this.sends('motive') && this.form.controls.motive.controls.descripcion.value === MOTIVE_OTHER
    );
  }

  /** Validador obligatorio que solo aplica si la sección se envía. */
  private requiredWhen(section: EntrySection): ValidatorFn {
    return (control) => (this.sends(section) ? Validators.required(control) : null);
  }

  /** Una sección se envía si está visible y es obligatoria, o es opcional y tiene datos. */
  private sends(section: EntrySection): boolean {
    const rule = this.entryTypeCatalog.find(this.form?.controls.tipo.value)?.sections[section];
    if (rule === 'required') return true;
    if (rule !== 'optional') return false;
    const value = this.form.controls[section].getRawValue() as Record<string, unknown>;
    const ignored =
      section === 'provider' ? ['tipoDocumento'] : section === 'order' ? ['moneda'] : [];
    return Object.entries(value).some(([key, v]) => !ignored.includes(key) && isFilled(v));
  }

  private toRequest(): NewEntryRequest {
    const { tipo, ubicacion, provider, order, motive } = this.form.getRawValue();
    return {
      tipo,
      sedeId: ubicacion.sede,
      inicio: toIsoDate(ubicacion.inicio),
      fin: toIsoDate(ubicacion.fin),
      responsableId: ubicacion.responsable,
      ...(this.sends('provider') && { proveedor: provider }),
      ...(this.sends('order') && { pedido: { ...order, monto: Number(order.monto) } }),
      ...(this.sends('motive') && {
        motivo: { ...motive, detalle: motive.descripcion === MOTIVE_OTHER ? motive.detalle : '' },
      }),
    };
  }

  private scrollToFirstError(): void {
    afterNextRender(
      () => {
        const first = (this.host.nativeElement as HTMLElement).querySelector<HTMLElement>(
          '.is-invalid',
        );
        first?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        first?.focus({ preventScroll: true });
      },
      { injector: this.injector },
    );
  }
}
