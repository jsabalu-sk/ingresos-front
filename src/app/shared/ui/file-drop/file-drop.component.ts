import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  input,
  output,
  signal,
} from '@angular/core';

/** Zona para elegir un archivo con clic o arrastrándolo; el contenido (textos) lo pone quien la usa. */
@Component({
  selector: 'app-file-drop',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './file-drop.component.html',
})
export class FileDropComponent {
  /** Tipos aceptados por el selector (ej. application/pdf). */
  readonly accept = input('');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly tone = input<'default' | 'error'>('default');
  readonly fileSelected = output<File>();

  protected readonly dragging = signal(false);

  protected onInput(event: Event): void {
    const element = event.target as HTMLInputElement;
    const file = element.files?.[0];
    element.value = '';
    if (file) this.fileSelected.emit(file);
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    if (!this.disabled()) this.dragging.set(true);
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file && !this.disabled()) this.fileSelected.emit(file);
  }
}
