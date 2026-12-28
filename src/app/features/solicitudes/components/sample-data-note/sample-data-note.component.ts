import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { AlertComponent } from '@shared/ui';
import { APP_CONFIG } from '@core/config/app-config.token';
import { DataSource } from '@core/config/data-sources';
import { usesMock } from '@core/data/provide-repository';

/** Aviso de que la fuente aún se simula por falta de servicio; con la API real no muestra nada. */
@Component({
  selector: 'app-sample-data-note',
  imports: [AlertComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block empty:hidden' },
  templateUrl: './sample-data-note.component.html',
})
export class SampleDataNoteComponent {
  private readonly config = inject(APP_CONFIG);

  readonly source = input.required<DataSource>();
  protected readonly simulated = computed(() => usesMock(this.config, this.source()));
}
