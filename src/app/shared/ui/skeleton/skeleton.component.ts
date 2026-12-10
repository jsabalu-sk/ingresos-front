import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Bloques grises animados mientras carga, con un texto opcional para lectores de pantalla y vista. */
@Component({
  selector: 'app-skeleton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'flex flex-col gap-3',
    role: 'status',
    '[attr.aria-label]': 'text() || "Cargando"',
  },
  templateUrl: './skeleton.component.html',
})
export class SkeletonComponent {
  /** Cantidad de bloques. */
  readonly rows = input(3);
  /** row: filas de lista (h-12); panel: tarjetas grandes (h-40). */
  readonly variant = input<'row' | 'panel'>('row');
  /** Texto bajo los bloques, ej. "Cargando solicitudes…". */
  readonly text = input('');

  protected readonly items = computed(() => Array.from({ length: this.rows() }, (_, i) => i));
}
