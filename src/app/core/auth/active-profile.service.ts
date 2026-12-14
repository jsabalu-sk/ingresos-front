import { Injectable, computed, inject, signal } from '@angular/core';
import { seesAllTrays } from '@core/config/access';
import {
  DEFAULT_TRAY_PROFILE,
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

  /**
   * Bandejas que puede ver. Con roles: Developer y Administrador, todas; Aprobador, Proveedor y Usuario, las suyas
   * (`profiles` de /auth/me); los demás, ninguna. Sin roles: las suyas o, si no tiene, todas.
   */
  readonly available = computed<readonly TrayProfile[]>(() => {
    if (this.auth.isDeveloper()) return ALL_PROFILES;
    const user = this.auth.user();
    const own = user?.trayProfiles ?? [];
    if (!this.auth.rolesEnforced) return own.length ? own : ALL_PROFILES;
    if (seesAllTrays(user?.roles ?? [])) return ALL_PROFILES;
    return this.auth.can('requests') ? own : [];
  });
  /** Si tiene al menos una bandeja (si no, Inicio no muestra indicadores ni la Bandeja abre). */
  readonly hasTrays = computed(() => this.available().length > 0);

  readonly profile = computed<TrayProfile>(() => {
    const chosen = this.chosen();
    const available = this.available();
    return chosen && available.includes(chosen) ? chosen : (available[0] ?? DEFAULT_TRAY_PROFILE);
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
