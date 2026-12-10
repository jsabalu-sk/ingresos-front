import { Observable } from 'rxjs';
import { FileUploadEvent } from './file.model';

/** Almacenamiento de archivos del backend, común a todos los módulos. */
export abstract class FileRepository {
  /** Sube un archivo y emite el avance; termina con el archivo guardado. */
  abstract upload(file: File): Observable<FileUploadEvent>;
  /** Descarga un archivo por su clave de almacenamiento. */
  abstract download(storageKey: string): Observable<Blob>;
}
