import { DOCUMENT, Injectable, inject } from '@angular/core';
import { APP_CONFIG } from '@core/config/app-config.token';
import { TenantTheme } from '@core/models';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly config = inject(APP_CONFIG);

  /** Aplica el color de la empresa a la interfaz. */
  apply(theme?: TenantTheme | null): void {
    const { primaryColor } = theme ?? this.config.defaultTheme;
    this.document.documentElement.style.setProperty('--brand-primary', primaryColor);
  }
}
