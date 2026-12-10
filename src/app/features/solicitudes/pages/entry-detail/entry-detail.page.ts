import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { APP_PATHS } from '@core/config/app-paths';
import { MODAL_TEXTS } from '@core/config/modal-texts';
import { FormatService } from '@core/format/format.service';
import { TenantService } from '@core/tenant/tenant.service';
import {
  BadgeComponent,
  ButtonComponent,
  SkeletonComponent,
  TabItem,
  TabsComponent,
} from '@shared/ui';
import { EntrySubmitComponent } from '../../components/entry-submit/entry-submit.component';
import { EntryTrayErrorComponent } from '../../components/entry-tray-error/entry-tray-error.component';
import { EntryTrayContext } from '../../data/entry-tray-context';
import { entryStatusView } from '../../models/entry-request.model';

export type EntrySection = 'requisitos' | 'personas' | 'etapas' | 'historial';

const TABS: readonly TabItem<EntrySection>[] = [
  { value: 'requisitos', label: 'Requisitos' },
  { value: 'personas', label: 'Personas' },
  { value: 'etapas', label: 'Etapas' },
  { value: 'historial', label: 'Historial' },
];

/**
 * Vista única de la solicitud (/solicitudes/:id): cabecera con acciones, datos generales, proveedor y las pestañas.
 * Cada pestaña es una ruta hija que se muestra debajo, así se puede compartir el enlace directo (p. ej. /etapas).
 */
@Component({
  selector: 'app-entry-detail-page',
  imports: [
    RouterLink,
    RouterOutlet,
    ButtonComponent,
    BadgeComponent,
    TabsComponent,
    SkeletonComponent,
    EntryTrayErrorComponent,
    EntrySubmitComponent,
  ],
  providers: [EntryTrayContext],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
  templateUrl: './entry-detail.page.html',
})
export class EntryDetailPage {
  private readonly router = inject(Router);
  protected readonly ctx = inject(EntryTrayContext);
  protected readonly format = inject(FormatService);
  protected readonly tenants = inject(TenantService);

  protected readonly paths = APP_PATHS;
  protected readonly modals = MODAL_TEXTS;
  /** Pestañas según el perfil: SMA no ve Personas; Salud ocupacional no ve Requisitos (solo personas). */
  protected readonly tabs = computed(() => {
    const { canSeePeople, canSeeDocuments } = this.ctx.tray;
    return TABS.filter(
      (t) =>
        (t.value !== 'personas' || canSeePeople()) &&
        (t.value !== 'requisitos' || canSeeDocuments()),
    );
  });
  protected readonly statusView = entryStatusView;

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.router.url),
    ),
    { initialValue: this.router.url },
  );
  /** Pestaña activa según la ruta (…/:id/etapas → etapas). */
  protected readonly section = computed<EntrySection>(() => {
    const path = this.url().split(/[?#]/)[0];
    return TABS.find((t) => path.includes(`/${t.value}`))?.value ?? 'requisitos';
  });

  constructor() {
    // Si abre una pestaña que su perfil no ve (p. ej. Salud en /requisitos), va a la primera que sí ve.
    effect(() => {
      const request = this.ctx.tray.detail.value();
      const tabs = this.tabs();
      const current = this.section();
      if (request && tabs.length && !tabs.some((t) => t.value === current)) {
        untracked(() => this.go(tabs[0].value, true));
      }
    });
  }

  protected go(section: EntrySection, replaceUrl = false): void {
    void this.router.navigate(['/solicitudes', this.ctx.id(), section], {
      queryParamsHandling: 'preserve',
      replaceUrl,
    });
  }

  protected date(value: string | null): string {
    return this.format.date(value) || '—';
  }
}
