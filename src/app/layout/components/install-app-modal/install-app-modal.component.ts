import { ChangeDetectionStrategy, Component, model } from '@angular/core';
import { MODAL_TEXTS } from '@core/config/modal-texts';
import { ModalComponent } from '@shared/ui';

/** Pasos para instalar la app en iPhone o iPad, donde el navegador no permite hacerlo con un botón. */
@Component({
  selector: 'app-install-app-modal',
  imports: [ModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './install-app-modal.component.html',
})
export class InstallAppModalComponent {
  readonly open = model(false);
  protected readonly texts = MODAL_TEXTS.installApp;
}
