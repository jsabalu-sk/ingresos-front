import { Injectable, computed, inject, signal } from '@angular/core';
import {
  TRAY_PROFILES,
  TrayProfile,
  isTrayProfile,
  trayProfileLabel,
} from '@core/config/profiles';
import { AuthService } from './auth.service';

const KEY = 'im.trayProfile';
const ALL_PROFILES: readonly TrayProfile[] = TRAY_PROFILES.map((p) => p.value);

/** Perfil de bandeja activo, limitado a los que dan los roles del usuario; la elección se guarda en la sesión del navegador. */
@Injectable({ providedIn: 'root' })
export class ActiveProfileService {
  private readonly auth = inject(AuthService);
  private readonly chosen = signal<TrayProfile | null>(this.read());

  /** Bandejas del usuario (/auth/me). Sin ningún rol de bandeja (p. ej. administrador) se muestran todas. */
  readonly available = computed<readonly TrayProfile[]>(() => {
    const own = this.auth.user()?.trayProfiles ?? [];
    return own.length ? own : ALL_PROFILES;
  });

  readonly profile = computed<TrayProfile>(() => {
    const chosen = this.chosen();
    const available = this.available();
    return chosen && available.includes(chosen) ? chosen : available[0];
  });
  readonly label = computed(() => trayProfileLabel(this.profile()));
  /** Perfiles del usuario con su nombre, para selectores (Inicio, Bandeja). */
  readonly options = computed(() => TRAY_PROFILES.filter((p) => this.available().includes(p.value)));

  /** Indica si el usuario puede ver esa bandeja. */
  allows(profile: TrayProfile): boolean {
    return this.available().includes(profile);
  }

  /** Cambia el perfil desde un `<select>` (ignora valores desconocidos). */
  setValue(value: string): void {
    if (isTrayProfile(value)) this.set(value);
  }

  set(profile: TrayProfile): void {
    if (!this.allows(profile)) return;
    this.chosen.set(profile);
    try {
      sessionStorage.setItem(KEY, profile);
    } catch {
      // Sin almacenamiento disponible: el perfil vive solo en memoria.
    }
  }

  private read(): TrayProfile | null {
    try {
      const stored = sessionStorage.getItem(KEY);
      return isTrayProfile(stored) ? stored : null;
    } catch {
      return null;
    }
  }
}
