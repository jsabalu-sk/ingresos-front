import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { APP_PATHS } from '@core/config/app-paths';
import { trayProfileLabel } from '@core/config/profiles';
import { ENTRY_SECTIONS, EntryTypeCatalog, EntryTypeConfig } from '@core/entry-types';
import {
  BadgeComponent,
  ButtonComponent,
  EmptyStateComponent,
  PageTitleComponent,
  SkeletonComponent,
} from '@shared/ui';
import { SaveScopeNoteComponent } from '../../components/save-scope-note/save-scope-note.component';

/** P-13 · Tipos de ingreso de la empresa (lista). */
@Component({
  selector: 'app-entry-types-page',
  imports: [
    RouterLink,
    BadgeComponent,
    ButtonComponent,
    EmptyStateComponent,
    PageTitleComponent,
    SkeletonComponent,
    SaveScopeNoteComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-5' },
  templateUrl: './entry-types.page.html',
})
export class EntryTypesPage {
  /** Solo datos locales: documentos y motivos se ven (y piden al backend) al editar cada tipo. */
  protected readonly catalog = inject(EntryTypeCatalog);

  protected readonly sections = ENTRY_SECTIONS;
  protected readonly profileLabel = trayProfileLabel;

  /** Ruta del editor por segmentos: el router codifica los espacios y tildes del `type_entry` (no hacerlo aquí). */
  protected editLink(type: EntryTypeConfig): readonly string[] {
    return [APP_PATHS.settingsRequestTypes, type.value];
  }
}
