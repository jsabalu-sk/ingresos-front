import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Person, fullName } from '@core/people';
import { ButtonComponent, EmptyStateComponent, IconComponent, SkeletonComponent } from '@shared/ui';

/** Personas con ingreso programado; "Verificar" las busca en garita. */
@Component({
  selector: 'app-gate-planned-list',
  imports: [ButtonComponent, EmptyStateComponent, IconComponent, SkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './gate-planned-list.component.html',
})
export class GatePlannedListComponent {
  readonly people = input<readonly Person[] | undefined>();
  readonly loading = input(false);
  readonly failed = input(false);
  readonly verify = output<Person>();
  readonly reload = output<void>();

  protected readonly fullName = fullName;
}
