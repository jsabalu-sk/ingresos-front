import { Id } from '@core/models';

/** Archivo guardado en el almacenamiento del backend (POST /files/upload). */
export interface StoredFile {
  readonly id: Id;
  /** Clave para descargarlo (GET /files/download/{url_storage}). */
  readonly storageKey: string;
  readonly nombre: string;
}

/** Avance de una subida: porcentaje mientras sube y el archivo al terminar. */
export type FileUploadEvent =
  | { readonly kind: 'progress'; readonly percent: number }
  | { readonly kind: 'done'; readonly file: StoredFile };

/** Reglas al cargar un archivo: se acepta cualquier tipo (`accept` vacío) hasta el tamaño máximo. */
export const DOCUMENT_UPLOAD_RULES = {
  accept: '',
  maxBytes: 50 * 1024 * 1024,
} as const;
