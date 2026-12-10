import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import {
  AbstractControl,
  FormArray,
  FormControl,
  FormGroup,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { APP_PATHS } from '@core/config/app-paths';
import { MODAL_TEXTS } from '@core/config/modal-texts';
import { TrayProfile } from '@core/config/profiles';
import {
  COMPLETED_BY_OPTIONS,
  DOCUMENT_CATEGORY,
  ENTRY_SECTIONS,
  EntrySection,
  EntryTypeCatalog,
  EntryTypeConfig,
  MOTIVE_OTHER,
  REQUIREMENT_CATEGORIES,
} from '@core/entry-types';
import { ToastService } from '@core/services/toast.service';
import { controlError } from '@shared/forms/form-errors';
import {
  BreadcrumbComponent,
  ButtonComponent,
  EmptyStateComponent,
  FormFieldComponent,
  ModalComponent,
  PageTitleComponent,
  SkeletonComponent,
} from '@shared/ui';
import {
  RequirementFormValue,
  SECTION_CHOICES,
  SectionChoice,
  duplicateKeys,
  finalKey,
  toEntryTypeConfig,
  toEntryTypeFormValue,
} from '../../entry-type-form';

type RequirementForm = FormGroup<{
  key: FormControl<string>;
  label: FormControl<string>;
  category: FormControl<string>;
  required: FormControl<boolean>;
  templateUrl: FormControl<string>;
  locked: FormControl<boolean>;
}>;

/** Clave `type_document`: mayúsculas, dígitos y guion bajo. */
const KEY_PATTERN = /^[A-Za-z0-9_]*$/;
const URL_PATTERN = /^https?:\/\/\S+$/;

/** P-13 · Editar un tipo de ingreso: secciones, quién completa, motivos y requisitos. */
@Component({
  selector: 'app-entry-type-edit-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    BreadcrumbComponent,
    ButtonComponent,
    EmptyStateComponent,
    FormFieldComponent,
    ModalComponent,
    PageTitleComponent,
    SkeletonComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
  templateUrl: './entry-type-edit.page.html',
})
export class EntryTypeEditPage {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  protected readonly catalog = inject(EntryTypeCatalog);

  /** `type_entry` de la ruta (ya decodificado por el router). */
  readonly tipo = input.required<string>();

  protected readonly listPath = APP_PATHS.settingsRequestTypes;
  protected readonly sections = ENTRY_SECTIONS;
  protected readonly sectionChoices = SECTION_CHOICES;
  protected readonly completedByOptions = COMPLETED_BY_OPTIONS;
  protected readonly categories = REQUIREMENT_CATEGORIES;
  protected readonly motiveOther = MOTIVE_OTHER;
  protected readonly resetTexts = MODAL_TEXTS.resetEntryType;

  protected readonly type = computed(() => this.catalog.find(this.tipo()));
  protected readonly notFound = computed(
    () => !this.catalog.resource.isLoading() && !!this.catalog.resource.value() && !this.type(),
  );
  protected readonly breadcrumb = computed(() => [
    { label: 'Solicitudes de ingreso', route: this.listPath },
    { label: this.type()?.label ?? 'Tipo de ingreso' },
  ]);

  protected readonly submitted = signal(false);
  protected readonly saving = signal(false);
  protected readonly confirmReset = signal(false);
  protected readonly keyError = signal<string | null>(null);

  protected readonly form = this.fb.group({
    label: ['', [Validators.required, Validators.maxLength(60)]],
    description: ['', Validators.maxLength(120)],
    completedBy: this.fb.control<TrayProfile>(COMPLETED_BY_OPTIONS[0].value),
    sections: this.fb.group({
      provider: this.fb.control<SectionChoice>('hidden'),
      order: this.fb.control<SectionChoice>('hidden'),
      motive: this.fb.control<SectionChoice>('hidden'),
    }),
    motives: this.fb.array<FormControl<string>>([]),
    requirements: this.fb.array<RequirementForm>([]),
  });

  protected get motives(): FormArray<FormControl<string>> {
    return this.form.controls.motives;
  }

  protected get requirements(): FormArray<RequirementForm> {
    return this.form.controls.requirements;
  }

  constructor() {
    // Carga el tipo en el formulario cuando llega (y si se cambia de tipo o de empresa).
    let loaded: EntryTypeConfig | undefined;
    effect(() => {
      const type = this.type();
      if (type && type !== loaded) {
        loaded = type;
        this.fill(type);
      }
    });
  }

  protected showsMotives(): boolean {
    return this.form.controls.sections.controls.motive.value !== 'hidden';
  }

  protected sectionControl(section: EntrySection): FormControl<SectionChoice> {
    return this.form.controls.sections.controls[section];
  }

  protected addMotive(): void {
    this.motives.push(this.fb.control('', Validators.maxLength(80)));
  }

  protected addRequirement(): void {
    this.requirements.push(
      this.requirementGroup({
        key: '',
        label: '',
        category: DOCUMENT_CATEGORY.GESTOR,
        required: true,
        templateUrl: '',
        locked: false,
      }),
    );
  }

  /** Mueve un requisito (cambia el orden en que se muestran en Requisitos). */
  protected move(index: number, delta: number): void {
    const target = index + delta;
    if (target < 0 || target >= this.requirements.length) return;
    const control = this.requirements.at(index);
    this.requirements.removeAt(index);
    this.requirements.insert(target, control);
    this.form.markAsDirty();
  }

  /** Clave que se usará (para mostrarla mientras se escribe el nombre). */
  protected keyPreview(group: RequirementForm): string {
    return finalKey(group.getRawValue()) || '—';
  }

  protected fieldError(control: AbstractControl): string | null {
    return controlError(control, this.submitted());
  }

  protected save(): void {
    const type = this.type();
    this.submitted.set(true);
    const value = this.form.getRawValue();
    const duplicated = duplicateKeys(value.requirements);
    this.keyError.set(
      duplicated.length ? `Hay requisitos con la misma clave: ${duplicated.join(', ')}.` : null,
    );
    const noMotives =
      value.sections.motive !== 'hidden' && !value.motives.some((m) => m.trim() !== '');
    if (!type || this.form.invalid || duplicated.length || noMotives) {
      this.form.markAllAsTouched();
      this.toast.error(noMotives ? 'Agrega al menos un motivo.' : 'Revisa los campos marcados.');
      return;
    }
    this.saving.set(true);
    this.catalog.save(toEntryTypeConfig(type.value, value)).subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.success('Tipo de ingreso guardado.');
        void this.router.navigateByUrl(this.listPath);
      },
      error: () => {
        this.saving.set(false);
        this.toast.error('No se pudo guardar el tipo de ingreso. Inténtalo de nuevo.');
      },
    });
  }

  protected reset(): void {
    const type = this.type();
    if (!type) return;
    this.saving.set(true);
    this.catalog.reset(type.value).subscribe({
      next: () => {
        this.saving.set(false);
        this.confirmReset.set(false);
        this.toast.success(this.resetTexts.success);
      },
      error: () => {
        this.saving.set(false);
        this.toast.error(this.resetTexts.error);
      },
    });
  }

  private fill(type: EntryTypeConfig): void {
    const value = toEntryTypeFormValue(type);
    this.motives.clear();
    value.motives.forEach(() => this.addMotive());
    this.requirements.clear();
    value.requirements.forEach((r) => this.requirements.push(this.requirementGroup(r)));
    this.form.reset({
      ...value,
      motives: [...value.motives],
      requirements: value.requirements.map((r) => ({ ...r })),
    });
    this.submitted.set(false);
    this.keyError.set(null);
  }

  private requirementGroup(value: RequirementFormValue): RequirementForm {
    return this.fb.group({
      key: [
        { value: value.key, disabled: value.locked },
        [Validators.maxLength(40), Validators.pattern(KEY_PATTERN)],
      ],
      label: [value.label, [Validators.required, Validators.maxLength(80)]],
      category: [value.category, Validators.required],
      required: [value.required],
      templateUrl: [value.templateUrl, Validators.pattern(URL_PATTERN)],
      locked: [value.locked],
    });
  }
}
