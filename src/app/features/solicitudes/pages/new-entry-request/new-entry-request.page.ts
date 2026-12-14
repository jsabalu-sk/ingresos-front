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
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AuthService } from '@core/auth/auth.service';
import { APP_PATHS } from '@core/config/app-paths';
import { MODAL_TEXTS } from '@core/config/modal-texts';
import { EntryTypeCatalog } from '@core/entry-types/entry-type-catalog.service';
import { ToastService } from '@core/services/toast.service';
import { TenantService } from '@core/tenant/tenant.service';
import { tenantResource } from '@core/tenant/tenant-resource';
import { controlError } from '@shared/forms/form-errors';
import { SubmitState } from '@shared/forms/submit-state';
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
  PROVIDER_DOCUMENT_TYPES,
  SectionRule,
} from '../../models';
import {
  FindEntryType,
  buildEntryRequestForm,
  resetEntryRequestForm,
  revalidateSections,
  toEntryRequest,
} from './new-entry-request.form';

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

  protected readonly submission = new SubmitState();
  protected readonly modals = MODAL_TEXTS;
  protected readonly confirmCancel = signal(false);
  /** Solicitud recién creada: abre el modal "Solicitud creada" (P-04). */
  protected readonly created = signal<CreatedEntryRequest | null>(null);
  protected readonly paths = APP_PATHS;
  protected readonly submitted = signal(false);

  private readonly findType: FindEntryType = (value) => this.entryTypeCatalog.find(value);
  protected readonly form = buildEntryRequestForm(this.fb, {
    currency: inject(TenantService).currency(),
    findType: this.findType,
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
    this.form.valueChanges.subscribe(() => revalidateSections(this.form));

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

  /** Valida, crea la solicitud y muestra el resultado. */
  protected submit(): void {
    this.submitted.set(true);
    this.form.markAllAsTouched();
    if (this.form.invalid || this.submission.saving()) {
      this.scrollToFirstError();
      return;
    }

    this.submission.run(this.requests.create(toEntryRequest(this.form, this.findType)), {
      onSuccess: (created) => {
        this.submitted.set(false);
        resetEntryRequestForm(this.form);
        this.created.set(created);
      },
      onError: () => this.toast.error('No se pudo crear la solicitud. Inténtalo de nuevo.'),
    });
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
