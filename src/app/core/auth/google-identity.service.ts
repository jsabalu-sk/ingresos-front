import { DOCUMENT, Injectable, inject } from '@angular/core';
import { APP_CONFIG } from '@core/config/app-config.token';

const GOOGLE_SCRIPT_URL = 'https://accounts.google.com/gsi/client';

/** Opciones del botón de Google que usa la app (subconjunto de Google Identity Services). */
export interface GoogleButtonOptions {
  readonly theme?: 'outline' | 'filled_blue' | 'filled_black';
  readonly size?: 'large' | 'medium' | 'small';
  readonly text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
  readonly shape?: 'rectangular' | 'pill' | 'circle' | 'square';
  /** Ancho en píxeles (Google admite de 200 a 400). */
  readonly width?: number;
}

interface GoogleCredentialResponse {
  readonly credential?: string;
}

interface GoogleIdentityApi {
  readonly accounts: {
    readonly id: {
      initialize(options: {
        client_id: string;
        callback: (response: GoogleCredentialResponse) => void;
      }): void;
      renderButton(element: HTMLElement, options: GoogleButtonOptions & { locale?: string }): void;
    };
  };
}

type WindowWithGoogle = Window & { google?: GoogleIdentityApi };

@Injectable({ providedIn: 'root' })
export class GoogleIdentityService {
  private readonly config = inject(APP_CONFIG);
  private readonly document = inject(DOCUMENT);
  private loading?: Promise<GoogleIdentityApi>;
  private initialized = false;
  /** Quién recibe la cuenta elegida: el último botón dibujado (login o modal de vincular). */
  private onCredential?: (credential: string) => void;

  /** Dibuja el botón de Google en `element`; `onCredential` recibe el ID token al elegir cuenta. */
  async renderButton(
    element: HTMLElement,
    onCredential: (credential: string) => void,
    options: GoogleButtonOptions = {},
  ): Promise<void> {
    const clientId = this.config.googleClientId;
    if (!clientId) throw new Error('Falta configurar el Client ID de Google.');

    const google = await this.load();
    this.onCredential = onCredential;
    // Google pide inicializar una sola vez; luego solo cambia quién recibe la respuesta.
    if (!this.initialized) {
      google.accounts.id.initialize({
        client_id: clientId,
        callback: ({ credential }) => this.handleCredential(credential),
      });
      this.initialized = true;
    }
    element.replaceChildren();
    google.accounts.id.renderButton(element, {
      theme: 'outline',
      size: 'large',
      text: 'signin_with',
      shape: 'rectangular',
      locale: 'es',
      ...options,
    });
  }

  /** Entrega el ID token al botón activo (en consola solo se indica si llegó, nunca el token). */
  private handleCredential(credential: string | undefined): void {
    console.info('[Google] Cuenta elegida', {
      credentialRecibido: Boolean(credential),
      receptor: Boolean(this.onCredential),
    });
    if (credential) this.onCredential?.(credential);
  }

  /** Carga el script de Google una sola vez; si falla, permite reintentar. */
  private load(): Promise<GoogleIdentityApi> {
    const win = this.document.defaultView as WindowWithGoogle | null;
    if (win?.google) return Promise.resolve(win.google);
    if (this.loading) return this.loading;

    this.loading = new Promise<GoogleIdentityApi>((resolve, reject) => {
      const script = this.document.createElement('script');
      script.src = GOOGLE_SCRIPT_URL;
      script.async = true;
      script.onload = () =>
        win?.google
          ? resolve(win.google)
          : reject(new Error('Google Identity Services no está disponible.'));
      script.onerror = () => {
        script.remove();
        reject(new Error('No se pudo cargar el inicio de sesión con Google.'));
      };
      this.document.head.appendChild(script);
    }).catch((error: unknown) => {
      this.loading = undefined;
      throw error;
    });
    return this.loading;
  }
}
