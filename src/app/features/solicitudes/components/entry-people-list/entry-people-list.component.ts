import { ChangeDetectionStrategy, Component, computed, input, model, output } from '@angular/core';
import { fullName } from '@core/people';
import { RouterLink } from '@angular/router';
import { BadgeComponent, ButtonComponent } from '@shared/ui';
import { EntryPerson, hasObservedInsurance, personProgress } from '../../models';

/** Personas de una solicitud con el avance de sus requisitos: tabla en escritorio, tarjetas en móvil. */
@Component({
  selector: 'app-entry-people-list',
  imports: [RouterLink, BadgeComponent, ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './entry-people-list.component.html',
})
export class EntryPeopleListComponent {
  readonly people = input.required<readonly EntryPerson[]>();
  /** Bandeja de la solicitud: si se indica, cada persona enlaza a sus requisitos. */
  readonly trayId = input<string>();
  /** Perfil revisor: el avance solo cuenta lo que revisa y se expresa en aprobados. */
  readonly reviewer = input<string | null>(null);
  /** Muestra casillas para elegir personas (solo el Gestor, para deshabilitarlas o habilitarlas). */
  readonly selectable = input(false);
  /** Ids de las personas elegidas. */
  readonly selected = model<readonly string[]>([]);

  /** El solicitante puede corregir a las personas con el SEGURO observado (botón "Editar datos"). */
  readonly editable = input(false);
  readonly edit = output<EntryPerson>();

  private readonly selectableIds = computed(() => this.people().map((person) => person.id));
  protected readonly allSelected = computed(() => {
    const ids = this.selectableIds();
    return ids.length > 0 && ids.every((id) => this.selected().includes(id));
  });
  protected readonly someSelected = computed(() => this.selected().length > 0 && !this.allSelected());

  protected isSelected(id: string): boolean {
    return this.selected().includes(id);
  }

  protected toggle(id: string, checked: boolean): void {
    this.selected.update((ids) => (checked ? [...ids, id] : ids.filter((current) => current !== id)));
  }

  protected toggleAll(checked: boolean): void {
    this.selected.set(checked ? this.selectableIds() : []);
  }

  protected readonly rows = computed(() =>
    this.people().map((person) => {
      const reviewer = this.reviewer() ?? undefined;
      const progress = personProgress(person, reviewer);
      return {
        person,
        name: fullName(person.persona) || '—',
        document: `${person.persona.tipoDocumento} ${person.persona.numeroDocumento}`.trim(),
        progress,
        canEdit: hasObservedInsurance(person) && !person.deshabilitada,
        // Sin requisitos configurados basta la etiqueta; no se muestra "0 de 0".
        progressText: progress.total
          ? `${reviewer ? progress.approved : progress.done} de ${progress.total} ${
              progress.total === 1 ? 'requisito' : 'requisitos'
            }${reviewer ? (progress.total === 1 ? ' aprobado' : ' aprobados') : ''}`
          : '',
      };
    }),
  );
}
