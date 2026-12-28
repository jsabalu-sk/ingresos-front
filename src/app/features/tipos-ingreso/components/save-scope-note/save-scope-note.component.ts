import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AlertComponent } from '@shared/ui';

/** Aviso de dónde se guarda cada dato de un tipo de ingreso. */
@Component({
  selector: 'app-save-scope-note',
  imports: [AlertComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  templateUrl: './save-scope-note.component.html',
})
export class SaveScopeNoteComponent {}
