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
import { MODAL_TEXTS, ModalTexts } from '@core/config/modal-texts';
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
import { Id } from '@core/models';
import { ToastService } from '@core/services/toast.service';
import { tenantResource } from '@core/tenant/tenant-resource';
import { controlError } from '@shared/forms/form-errors';
import { SubmitState } from '@shared/forms/submit-state';
import {
  AlertComponent,
  ButtonComponent,
  EmptyStateComponent,
  FormFieldComponent,
  IconComponent,
  ModalComponent,
  PageTitleComponent,
  SelectComponent,
  SkeletonComponent,
  TabItem,
  TabsComponent,
} from '@shared/ui';
import { SaveScopeNoteComponent } from '../../components/save-scope-note/save-scope-note.component';
import {
  RequirementFormValue,
  SECTION_CHOICES,
  SectionChoice,
  duplicateNames,
  toEntryTypeConfig,
  toEntryTypeFormValue,
} from '../../entry-type-form';

type RequirementForm = FormGroup<{
  id: FormControl<Id | null>;
  name: FormControl<string>;
  category: FormControl<string>;
  required: FormControl<boolean>;
  locked: FormControl<boolean>;
}>;

type EditTab = 'data' | 'documents';

const TABS: readonly TabItem<EditTab>[] = [
  { value: 'data', label: 'Datos y secciones' },
  { value: 'documents', label: 'Documentos requeridos' },
];

/** P-13 · Editar un tipo de ingreso: secciones, quién completa, motivos y requisitos. */
@Component({
  selector: 'app-entry-type-edit-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    AlertComponent,
    IconComponent,
    SaveScopeNoteComponent,
    TabsComponent,
    ButtonComponent,
    EmptyStateComponent,
    FormFieldComponent,
    ModalComponent,
    PageTitleComponent,
    SkeletonComponent,
    SelectComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
  templateUrl: './entry-type-edit.page.html',
})
export class EntryTypeEditPage {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly catalog = inject(EntryTypeCatalog);

  /** `type_entry` de la ruta (ya decodificado por el router). */
  readonly tipo = input.required<string>();

  protected readonly listPath = APP_PATHS.settingsRequestTypes;
  protected readonly tabs = TABS;
  protected readonly tab = signal<EditTab>('data');
  protected readonly sections = ENTRY_SECTIONS;
  protected readonly sectionChoices = SECTION_CHOICES;
  protected readonly completedByOptions = COMPLETED_BY_OPTIONS;
  protected readonly categories = REQUIREMENT_CATEGORIES;
  protected readonly motiveOther = MOTIVE_OTHER;
  protected readonly resetTexts = MODAL_TEXTS.resetEntryType;

  /** Solo este tipo, con sus documentos y motivos del backend. */
  protected readonly typeResource = tenantResource({
    params: () => this.tipo(),
    stream: (tipo) => this.catalog.get(tipo),
  });
  protected readonly type = computed(() => this.typeResource.value() ?? undefined);
  protected readonly notFound = computed(
    () => this.typeResource.status() === 'resolved' && this.typeResource.value() === null,
  );

  protected readonly submitted = signal(false);
  protected readonly submission = new SubmitState();
  protected readonly confirmReset = signal(false);
  /** Documento guardado que se pide quitar; null con el modal cerrado. */
  protected readonly removing = signal<RequirementForm | null>(null);
  protected readonly removeTexts = computed<ModalTexts>(() => ({
    ...MODAL_TEXTS.removeRequirement,
    title: `¿Quitar ${this.removing()?.controls.name.value || 'el documento'}?`,
  }));
  /** Ids de los documentos quitados: se eliminan en el backend al guardar. */
  private removedIds: readonly Id[] = [];
  protected readonly nameError = signal<string | null>(null);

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
        id: null,
        name: '',
        category: DOCUMENT_CATEGORY.GESTOR,
        required: true,
        locked: false,
      }),
    );
  }

  /** Quita un documento nuevo; si ya está guardado, primero pide confirmar. */
  protected askRemove(group: RequirementForm): void {
    if (group.controls.locked.value) this.removing.set(group);
    else this.removeRequirement(group);
  }

  protected confirmRemove(): void {
    const group = this.removing();
    if (group) this.removeRequirement(group);
    this.removing.set(null);
  }

  private removeRequirement(group: RequirementForm): void {
    const id = group.controls.id.value;
    if (id !== null) this.removedIds = [...this.removedIds, id];
    this.requirements.removeAt(this.requirements.controls.indexOf(group));
    this.nameError.set(null);
    this.form.markAsDirty();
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

  protected fieldError(control: AbstractControl): string | null {
    return controlError(control, this.submitted());
  }

  protected save(): void {
    const type = this.type();
    this.submitted.set(true);
    const value = this.form.getRawValue();
    const duplicated = duplicateNames(value.requirements);
    this.nameError.set(
      duplicated.length ? `Hay documentos con el mismo nombre: ${duplicated.join(', ')}.` : null,
    );
    const noMotives =
      value.sections.motive !== 'hidden' && !value.motives.some((m) => m.trim() !== '');
    if (!type || this.form.invalid || duplicated.length || noMotives) {
      this.form.markAllAsTouched();
      const { label, description, motives } = this.form.controls;
      const inData = noMotives || label.invalid || description.invalid || motives.invalid;
      this.tab.set(inData ? 'data' : 'documents');
      this.toast.error(noMotives ? 'Agrega al menos un motivo.' : 'Revisa los campos marcados.');
      return;
    }
    this.submission.run(this.catalog.save(toEntryTypeConfig(type.value, value), this.removedIds), {
      onSuccess: () => {
        this.toast.success('Tipo de ingreso guardado.');
        void this.router.navigateByUrl(this.listPath);
      },
      onError: () => this.toast.error('No se pudo guardar el tipo de ingreso. Inténtalo de nuevo.'),
    });
  }

  protected reset(): void {
    const type = this.type();
    if (!type) return;
    this.submission.run(this.catalog.reset(type.value), {
      onSuccess: () => {
        this.confirmReset.set(false);
        this.typeResource.reload();
        this.toast.success(this.resetTexts.success);
      },
      onError: () => this.toast.error(this.resetTexts.error),
    });
  }

  private fill(type: EntryTypeConfig): void {
    const value = toEntryTypeFormValue(type);
    this.motives.clear();
    // Ya guardados en el backend: no hay servicio para editarlos ni quitarlos.
    value.motives.forEach((m) => this.motives.push(this.fb.control({ value: m, disabled: true })));
    this.requirements.clear();
    this.removedIds = [];
    value.requirements.forEach((r) => this.requirements.push(this.requirementGroup(r)));
    this.form.reset({
      ...value,
      motives: [...value.motives],
      requirements: value.requirements.map((r) => ({ ...r })),
    });
    this.submitted.set(false);
    this.nameError.set(null);
  }

  // Ya guardado (`locked`): el backend no permite cambiar nombre ni categoría; Obligatorio y Quitar necesitan su id.
  private requirementGroup(value: RequirementFormValue): RequirementForm {
    const locked = value.locked;
    return this.fb.group({
      id: this.fb.control<Id | null>(value.id),
      name: [
        { value: value.name, disabled: locked },
        [Validators.required, Validators.maxLength(80)],
      ],
      category: [{ value: value.category, disabled: locked }, Validators.required],
      required: [{ value: value.required, disabled: locked && value.id === null }],
      locked: [locked],
    });
  }
}
