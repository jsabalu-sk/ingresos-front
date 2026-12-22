import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { TRAY_PROFILE } from '@core/config/profiles';
import { EntryExtensionsPanelComponent } from '../../components/entry-extensions-panel/entry-extensions-panel.component';
import { EntryTrayContext } from '../../data/entry-tray-context';

/** P-21 · Pestaña Ampliaciones de la solicitud abierta desde una bandeja. */
@Component({
  selector: 'app-entry-extensions-page',
  imports: [EntryExtensionsPanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
  templateUrl: './entry-extensions.page.html',
})
export class EntryExtensionsPage {
  protected readonly ctx = inject(EntryTrayContext);
  protected readonly tray = this.ctx.tray;

  /** Pide la ampliación el Responsable de la solicitud. */
  protected readonly isResponsible = computed(
    () => this.tray.detail.value()?.perfil === TRAY_PROFILE.PROFILE_RESPONSIBLE,
  );
}
