import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  effect,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { MODAL_TEXTS, ModalTexts } from '@core/config/modal-texts';
import {
  EntryRequirement,
  EntryRule,
  EntryRuleErrors,
  PERSON_REQUIREMENTS,
  RequirementEffect,
  entryRuleErrors,
  newEntryRule,
  personRequirementLabel,
} from '@core/entry-types';
import { FormFieldComponent, ModalComponent, SelectComponent, SelectOption } from '@shared/ui';
import { DOCUMENT_EFFECTS, NO_CHANGE, PERSON_EFFECTS } from '../../entry-rule-view';
import { MultiSelectComponent } from '../multi-select/multi-select.component';
import { RegisterLinkComponent } from '../register-link/register-link.component';

/** Suma a las opciones los valores de la regla que ya no existen, para poder verlos y quitarlos. */
function withMissing(
  options: readonly SelectOption[],
  values: readonly string[],
  label: (value: string) => string,
): readonly SelectOption[] {
  const missing = values.filter((v) => !options.some((o) => o.value === v));
  return [...options, ...missing.map((value) => ({ value, label: label(value) }))];
}

/** Modal para crear o editar una regla por motivo y sede. Emite la regla válida; guarda la página. */
@Component({
  selector: 'app-entry-rule-modal',
  imports: [
    ModalComponent,
    FormFieldComponent,
    SelectComponent,
    MultiSelectComponent,
    RegisterLinkComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './entry-rule-modal.component.html',
})
export class EntryRuleModalComponent {
  /** Regla a editar (o una nueva sin nombre); null con el modal cerrado. */
  readonly rule = model<EntryRule | null>(null);
  /** `type_entry`, para el enlace a Editar. */
  readonly tipo = input.required<string>();
  readonly busy = input(false, { transform: booleanAttribute });
  /** Si el tipo muestra la sección Motivo. */
  readonly usesMotives = input(false, { transform: booleanAttribute });
  readonly motives = input<readonly SelectOption[]>([]);
  readonly locations = input<readonly SelectOption[]>([]);
  readonly documents = input<readonly EntryRequirement[]>([]);
  readonly saved = output<EntryRule>();

  protected readonly documentEffects = DOCUMENT_EFFECTS;
  protected readonly personEffects = PERSON_EFFECTS;
  protected readonly personRequirements = PERSON_REQUIREMENTS.map((value) => ({
    value,
    label: personRequirementLabel(value),
  }));

  protected readonly texts = computed<ModalTexts>(() => ({
    ...MODAL_TEXTS.entryRule,
    title: this.rule()?.name ? 'Editar regla' : MODAL_TEXTS.entryRule.title,
  }));

  /** Copia que se edita; no cambia la regla hasta guardar. */
  protected readonly draft = signal<EntryRule>(newEntryRule());
  protected readonly submitted = signal(false);
  protected readonly errors = computed<EntryRuleErrors>(() =>
    this.submitted() ? entryRuleErrors(this.draft()) : {},
  );

  protected readonly motiveOptions = computed(() =>
    withMissing(this.motives(), this.draft().motives, (m) => `${m} (ya no existe)`),
  );
  /** Documentos del tipo y los que la regla cambia aunque ya no existan. */
  protected readonly documentOptions = computed(() =>
    withMissing(
      this.documents().map((d) => ({ value: d.name, label: d.name })),
      Object.keys(this.draft().documents),
      (name) => `${name} (ya no existe)`,
    ),
  );
  protected readonly locationOptions = computed(() =>
    withMissing(this.locations(), this.draft().locationIds, () => 'Sede no disponible'),
  );

  constructor() {
    effect(() => {
      const rule = this.rule();
      if (!rule) return;
      this.draft.set(rule);
      this.submitted.set(false);
    });
  }

  protected patch(changes: Partial<EntryRule>): void {
    this.draft.update((rule) => ({ ...rule, ...changes }));
  }

  protected effectOf(group: 'documents' | 'personRequirements', name: string): string {
    return this.draft()[group][name] ?? NO_CHANGE;
  }

  /** "Sin cambio" quita el requisito de la regla. */
  protected setEffect(
    group: 'documents' | 'personRequirements',
    name: string,
    value: string,
  ): void {
    const rest = Object.fromEntries(
      Object.entries(this.draft()[group]).filter(([key]) => key !== name),
    );
    this.patch({
      [group]: value === NO_CHANGE ? rest : { ...rest, [name]: value as RequirementEffect },
    });
  }

  protected close(): void {
    if (!this.busy()) this.rule.set(null);
  }

  protected save(): void {
    this.submitted.set(true);
    const rule = this.draft();
    if (this.busy() || Object.keys(entryRuleErrors(rule)).length) return;
    this.saved.emit({ ...rule, name: rule.name.trim() });
  }
}
