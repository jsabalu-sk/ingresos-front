import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { APP_PATHS } from '@core/config/app-paths';
import { MODAL_TEXTS, ModalTexts } from '@core/config/modal-texts';
import { TenantService } from '@core/tenant/tenant.service';
import { ConfirmsLeave } from '@shared/navigation/leave.guard';
import {
  BadgeComponent,
  ButtonComponent,
  ModalComponent,
  SkeletonComponent,
  TabItem,
  TabsComponent,
} from '@shared/ui';
import { EntrySummaryComponent } from '../../components/entry-summary/entry-summary.component';
import { EntrySubmitComponent } from '../../components/entry-submit/entry-submit.component';
import { EntryTrayErrorComponent } from '../../components/entry-tray-error/entry-tray-error.component';
import { EntryTrayContext } from '../../data/entry-tray-context';
import { PendingSend, countText, entryStatusView } from '../../models';

export type EntrySection = 'requisitos' | 'personas' | 'etapas' | 'ampliaciones' | 'historial';

const LEAVE_TEXTS: Readonly<Record<PendingSend, ModalTexts>> = {
  request: MODAL_TEXTS.leaveUnsentRequest,
  incomplete: MODAL_TEXTS.leaveIncompleteRequest,
  review: MODAL_TEXTS.leaveUnsentReview,
  partialReview: MODAL_TEXTS.leavePartialReview,
};

const TABS: readonly TabItem<EntrySection>[] = [
  { value: 'requisitos', label: 'Requisitos' },
  { value: 'personas', label: 'Personas' },
  { value: 'etapas', label: 'Etapas' },
  { value: 'ampliaciones', label: 'Ampliaciones' },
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
    ModalComponent,
    TabsComponent,
    SkeletonComponent,
    EntryTrayErrorComponent,
    EntrySubmitComponent,
    EntrySummaryComponent,
  ],
  providers: [EntryTrayContext],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
  templateUrl: './entry-detail.page.html',
})
export class EntryDetailPage implements ConfirmsLeave {
  private readonly router = inject(Router);
  protected readonly ctx = inject(EntryTrayContext);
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

  // ----- Salir sin enviar -----

  private readonly submitButton = viewChild(EntrySubmitComponent);
  protected readonly leaveOpen = signal(false);
  private readonly leaveKind = signal<PendingSend>('request');
  protected readonly leaveTexts = computed<ModalTexts>(() => {
    const texts = LEAVE_TEXTS[this.leaveKind()];
    if (this.leaveKind() !== 'partialReview') return texts;
    const { documents, people } = this.ctx.decision.missing();
    return {
      ...texts,
      description: `Lo que revisaste quedó guardado, pero todavía te falta revisar ${countText(documents, people)}. Complétalo y envía tu revisión.`,
    };
  });
  private resolveLeave: ((leave: boolean) => void) | null = null;

  /** Lo llama `leaveGuard` al ir a otro menú; cambiar de pestaña no cuenta como salir. */
  confirmLeave(): boolean | Promise<boolean> {
    const kind = this.ctx.pendingSend.kind();
    if (!kind) return true;
    this.answerLeave(false);
    this.leaveKind.set(kind);
    this.leaveOpen.set(true);
    return new Promise((resolve) => (this.resolveLeave = resolve));
  }

  protected answerLeave(leave: boolean): void {
    this.leaveOpen.set(false);
    this.resolveLeave?.(leave);
    this.resolveLeave = null;
  }

  /** Se queda y, si ya está completa, abre la confirmación de envío. */
  protected stayAndSend(): void {
    this.answerLeave(false);
    if (this.leaveKind() === 'request' || this.leaveKind() === 'review') this.submitButton()?.start();
  }

  protected go(section: EntrySection, replaceUrl = false): void {
    void this.router.navigate(['/solicitudes', this.ctx.id(), section], {
      queryParamsHandling: 'preserve',
      replaceUrl,
    });
  }
}
