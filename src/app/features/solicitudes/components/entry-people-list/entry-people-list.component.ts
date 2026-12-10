import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { fullName } from '@core/people';
import { RouterLink } from '@angular/router';
import { BadgeComponent, ButtonComponent } from '@shared/ui';
import { EntryPerson, personProgress } from '../../models/entry-request.model';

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

  protected readonly rows = computed(() =>
    this.people().map((person) => {
      const reviewer = this.reviewer() ?? undefined;
      const progress = personProgress(person, reviewer);
      return {
        person,
        name: fullName(person.persona) || '—',
        document: `${person.persona.tipoDocumento} ${person.persona.numeroDocumento}`.trim(),
        progress,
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
