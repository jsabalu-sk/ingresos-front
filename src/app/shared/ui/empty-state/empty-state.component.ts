import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IconComponent, IconName } from '../icon/icon.component';

/** Mensaje de vacío, sin resultados o error, con acciones opcionales (ng-content). */
@Component({
  selector: 'app-empty-state',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'hostClass()', '[attr.role]': "tone() === 'error' ? 'alert' : null" },
  templateUrl: './empty-state.component.html',
})
export class EmptyStateComponent {
  readonly title = input('Sin resultados');
  readonly message = input<string>();
  /** Icono sobre el título (solo centrado). */
  readonly icon = input<IconName>();
  /** center: centrado (tablas); start: alineado a la izquierda dentro de un panel (diseño de las pantallas). */
  readonly align = input<'center' | 'start'>('center');
  /** error: se anuncia a lectores de pantalla. */
  readonly tone = input<'default' | 'error'>('default');

  protected readonly hostClass = computed(() =>
    this.align() === 'start'
      ? 'flex flex-col items-start gap-3 leading-[1.45]'
      : 'flex flex-col items-center justify-center gap-2 px-6 py-12 text-center',
  );
}
