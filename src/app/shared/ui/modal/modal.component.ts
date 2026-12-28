import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  model,
  output,
} from '@angular/core';
import { ButtonComponent, ButtonVariant } from '../button/button.component';
import { IconComponent } from '../icon/icon.component';
import { ModalTexts } from '@core/config/modal-texts';

/**
 * Modal base. Con `[texts]` pinta título, descripción y los botones secundario/principal
 * (`(secondary)` cierra si nadie lo escucha). Un pie distinto se proyecta con `modal-footer`.
 */
@Component({
  selector: 'app-modal',
  imports: [ButtonComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'dismiss()' },
  templateUrl: './modal.component.html',
})
export class ModalComponent {
  readonly open = model(false);
  readonly texts = input<ModalTexts>();
  /** Título sin catálogo (prioridad sobre `texts.title`). */
  readonly title = input('');
  readonly size = input<'sm' | 'md' | 'lg' | 'xl'>('md');
  /** Botón principal cargando; además bloquea cerrar. */
  readonly busy = input(false, { transform: booleanAttribute });
  /** `danger` si el botón principal elimina o bloquea. */
  readonly primaryVariant = input<ButtonVariant>('primary');
  readonly primaryDisabled = input(false, { transform: booleanAttribute });
  /** Oculta el botón principal aunque `texts.primary` exista (ej. aún no hay archivo). */
  readonly hidePrimary = input(false, { transform: booleanAttribute });
  /** `form` al que el botón principal hace submit (Enter en el formulario también guarda). */
  readonly primaryForm = input<string>();

  readonly primary = output<void>();
  readonly secondary = output<void>();

  protected readonly heading = computed(() => this.title() || this.texts()?.title || '');
  protected readonly showPrimary = computed(() => !!this.texts()?.primary && !this.hidePrimary());

  protected sizeClass() {
    return { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-6xl' }[this.size()];
  }

  close(): void {
    this.open.set(false);
  }

  /** Esc, fondo o ✕: no cierra mientras trabaja. */
  protected dismiss(): void {
    if (this.open() && !this.busy()) this.close();
  }

  protected onSecondary(): void {
    if (this.busy()) return;
    this.secondary.emit();
    this.close();
  }

  protected onPrimary(): void {
    // Con primaryForm el submit lo maneja el formulario.
    if (!this.primaryForm()) this.primary.emit();
  }
}
