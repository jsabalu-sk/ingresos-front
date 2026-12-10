import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { GoogleButtonOptions, GoogleIdentityService } from '@core/auth/google-identity.service';

/** Ancho que admite el botón oficial de Google (px). */
const GOOGLE_BUTTON_WIDTH = { min: 200, max: 400 } as const;

/** Botón oficial de "Iniciar sesión con Google"; emite el ID token al elegir la cuenta. */
@Component({
  selector: 'app-google-sign-in',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-4' },
  templateUrl: './google-sign-in.component.html',
})
export class GoogleSignInComponent {
  private readonly google = inject(GoogleIdentityService);
  private readonly container = viewChild.required<ElementRef<HTMLElement>>('container');

  /** Dónde va el separador "o": arriba o abajo del botón (junto a otro formulario) o ninguno. */
  readonly divider = input<'above' | 'below' | 'none'>('above');
  /** Color y forma del botón de Google (por defecto blanco y rectangular). */
  readonly theme = input<GoogleButtonOptions['theme']>('outline');
  readonly shape = input<GoogleButtonOptions['shape']>('rectangular');
  /** Ancho máximo del botón en px (Google admite 200–400). */
  readonly maxWidth = input<number>(GOOGLE_BUTTON_WIDTH.max);

  /** ID token de Google cuando el usuario elige su cuenta. */
  readonly credential = output<string>();

  protected readonly loadError = signal<string | null>(null);

  constructor() {
    afterNextRender(() => void this.render());
  }

  /** Dibuja el botón de Google ajustado al ancho disponible. */
  private async render(): Promise<void> {
    const element = this.container().nativeElement;
    const max = Math.min(GOOGLE_BUTTON_WIDTH.max, this.maxWidth());
    const width = Math.min(max, Math.max(GOOGLE_BUTTON_WIDTH.min, Math.floor(element.clientWidth)));
    try {
      await this.google.renderButton(element, (token) => this.credential.emit(token), {
        width,
        theme: this.theme(),
        shape: this.shape(),
      });
    } catch (error) {
      this.loadError.set(
        error instanceof Error ? error.message : 'No se pudo cargar el inicio de sesión con Google.',
      );
    }
  }
}
