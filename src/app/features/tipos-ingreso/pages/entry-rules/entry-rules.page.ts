import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { RouterLink } from '@angular/router';
import { APP_PATHS } from '@core/config/app-paths';
import { MODAL_TEXTS, ModalTexts } from '@core/config/modal-texts';
import { EntryRule, EntryRuleRepository, EntryTypeCatalog, newEntryRule } from '@core/entry-types';
import { LocationRepository } from '@core/locations';
import { ToastService } from '@core/services/toast.service';
import { tenantResource } from '@core/tenant/tenant-resource';
import {
  BreadcrumbComponent,
  ButtonComponent,
  EmptyStateComponent,
  ModalComponent,
  PageTitleComponent,
  SelectOption,
  SkeletonComponent,
  toSelectOptions,
} from '@shared/ui';
import { EntryRuleModalComponent } from '../../components/entry-rule-modal/entry-rule-modal.component';
import { EntryRulePreviewComponent } from '../../components/entry-rule-preview/entry-rule-preview.component';
import { entryRuleSummary } from '../../entry-rule-view';

/** P-13 · Reglas de un tipo de ingreso: qué cambia según el motivo y la sede. */
@Component({
  selector: 'app-entry-rules-page',
  imports: [
    RouterLink,
    BreadcrumbComponent,
    PageTitleComponent,
    ButtonComponent,
    EmptyStateComponent,
    SkeletonComponent,
    ModalComponent,
    EntryRuleModalComponent,
    EntryRulePreviewComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
  templateUrl: './entry-rules.page.html',
})
export class EntryRulesPage {
  private readonly repository = inject(EntryRuleRepository);
  private readonly catalog = inject(EntryTypeCatalog);
  private readonly locationsRepo = inject(LocationRepository);
  private readonly toast = inject(ToastService);

  /** `type_entry` de la ruta (ya decodificado por el router). */
  readonly tipo = input.required<string>();

  protected readonly listPath = APP_PATHS.settingsRequestTypes;

  /** El tipo con sus documentos y motivos del backend. */
  protected readonly typeResource = tenantResource({
    params: () => this.tipo(),
    stream: (tipo) => this.catalog.get(tipo),
  });
  protected readonly type = computed(() => this.typeResource.value() ?? undefined);
  protected readonly notFound = computed(
    () => this.typeResource.status() === 'resolved' && this.typeResource.value() === null,
  );
  protected readonly breadcrumb = computed(() => [
    { label: 'Solicitudes de ingreso', route: this.listPath },
    { label: `Reglas · ${this.type()?.label ?? 'Tipo de ingreso'}` },
  ]);

  private readonly rulesResource = tenantResource({
    params: () => this.tipo(),
    stream: (tipo) => this.repository.list(tipo),
  });
  protected readonly rules = computed(() => this.rulesResource.value() ?? []);

  protected readonly locationsResource = tenantResource({
    stream: () => this.locationsRepo.locations(),
  });
  private readonly organizations = tenantResource({
    stream: () => this.locationsRepo.organizations(),
  });

  protected readonly usesMotives = computed(() => !!this.type()?.sections.motive);
  protected readonly motiveOptions = computed<readonly SelectOption[]>(() =>
    (this.type()?.motives ?? []).map((m) => ({ value: m, label: m })),
  );
  protected readonly documents = computed(() => this.type()?.requirements ?? []);
  /** "Sociedad · Sede", porque puede haber sedes con el mismo nombre. */
  protected readonly locationOptions = computed<readonly SelectOption[]>(() => {
    const names = new Map((this.organizations.value() ?? []).map((o) => [String(o.id), o.nombre]));
    return toSelectOptions(
      this.locationsResource.value() ?? [],
      (l) => l.id,
      (l) => [names.get(String(l.organizationId)), l.nombre].filter(Boolean).join(' · '),
    );
  });

  protected readonly rows = computed(() => {
    const names = new Map(this.locationOptions().map((o) => [o.value, o.label]));
    return this.rules().map((rule) => ({
      rule,
      summary: entryRuleSummary(rule, (id) => names.get(id) ?? 'Sede no disponible'),
    }));
  });

  /** Regla que se crea o edita; null con el modal cerrado. */
  protected readonly editing = signal<EntryRule | null>(null);
  protected readonly deleting = signal<EntryRule | null>(null);
  protected readonly saving = signal(false);
  protected readonly deleteTexts = computed<ModalTexts>(() => ({
    ...MODAL_TEXTS.deleteEntryRule,
    title: `¿Eliminar la regla "${this.deleting()?.name ?? ''}"?`,
  }));

  protected create(): void {
    this.editing.set(newEntryRule());
  }

  protected save(rule: EntryRule): void {
    this.run(this.repository.save(this.tipo(), rule), MODAL_TEXTS.entryRule, () =>
      this.editing.set(null),
    );
  }

  protected remove(): void {
    const rule = this.deleting();
    if (!rule) return;
    this.run(this.repository.remove(this.tipo(), rule.id), MODAL_TEXTS.deleteEntryRule, () =>
      this.deleting.set(null),
    );
  }

  /** Ejecuta el cambio, avisa el resultado y recarga la lista. */
  private run(
    action: Observable<void>,
    texts: { readonly success: string; readonly error: string },
    done: () => void,
  ): void {
    if (this.saving()) return;
    this.saving.set(true);
    action.subscribe({
      next: () => {
        this.saving.set(false);
        done();
        this.toast.success(texts.success);
        this.rulesResource.reload();
      },
      error: () => {
        this.saving.set(false);
        this.toast.error(texts.error);
      },
    });
  }
}
