import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Encabezado de página del portal: título 24 px color principal, descripción y acciones a la derecha. */
@Component({
  selector: 'app-page-title',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-wrap items-center gap-4 sm:gap-5' },
  templateUrl: './page-title.component.html',
})
export class PageTitleComponent {
  readonly title = input.required<string>();
  readonly description = input<string>();
}
