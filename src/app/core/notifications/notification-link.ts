import { APP_PATHS } from '@core/config/app-paths';

/** Devuelve la ruta del aviso solo si es interna; si no, el inicio. */
export function internalPath(url: string | null | undefined): string {
  return url && /^\/(?![/\\])/.test(url) ? url : APP_PATHS.home;
}
