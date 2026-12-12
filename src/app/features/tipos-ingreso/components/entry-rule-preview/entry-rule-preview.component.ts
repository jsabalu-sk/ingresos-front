import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  signal,
} from '@angular/core';
import {
  EntryRequirement,
  EntryRule,
  PERSON_REQUIREMENTS,
  evaluateEntryRules,
  personRequirementLabel,
} from '@core/entry-types';
import { BadgeComponent, SelectComponent, SelectOption } from '@shared/ui';
import { EFFECT_VIEW } from '../../entry-rule-view';

/** Simulador: con un motivo y una sede, muestra qué se pediría y cómo se aprobaría la solicitud. */
@Component({
  selector: 'app-entry-rule-preview',
  imports: [BadgeComponent, SelectComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-5' },
  templateUrl: './entry-rule-preview.component.html',
})
export class EntryRulePreviewComponent {
  readonly rules = input.required<readonly EntryRule[]>();
  readonly usesMotives = input(false, { transform: booleanAttribute });
  readonly motives = input<readonly SelectOption[]>([]);
  readonly locations = input<readonly SelectOption[]>([]);
  readonly documents = input<readonly EntryRequirement[]>([]);

  protected readonly motive = signal('');
  protected readonly locationId = signal('');

  protected readonly outcome = computed(() => {
    const outcome = evaluateEntryRules(
      this.rules(),
      { motive: this.motive(), locationId: this.locationId() },
      this.documents(),
      PERSON_REQUIREMENTS,
    );
    return {
      requirements: [
        ...outcome.documents.map((d) => ({ name: d.name, view: EFFECT_VIEW[d.effect] })),
        ...outcome.personRequirements.map((p) => ({
          name: `${personRequirementLabel(p.name)} · por persona`,
          view: EFFECT_VIEW[p.effect],
        })),
      ],
      autoApprove: outcome.autoApprove,
      applied: outcome.applied.map((r) => r.name).join(', '),
    };
  });
}
