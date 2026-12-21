import { HttpEventType } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, filter, map } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import { toStoredFile } from './file-mappers';
import { FileUploadEvent } from './file.model';

/** Almacenamiento de archivos del backend, común a todos los módulos. */
@Injectable({ providedIn: 'root' })
export class FileRepository {
  private readonly api = inject(ApiService);

  /** Sube un archivo y emite el avance; termina con el archivo guardado. */
  upload(file: File): Observable<FileUploadEvent> {
    const form = new FormData();
    form.append('file', file, file.name);
    return this.api.postFormWithProgress<unknown>('files/upload', form).pipe(
      filter(
        (event) =>
          event.type === HttpEventType.UploadProgress || event.type === HttpEventType.Response,
      ),
      map((event): FileUploadEvent => {
        if (event.type === HttpEventType.Response)
          return { kind: 'done', file: toStoredFile(event.body) };
        const total = event.type === HttpEventType.UploadProgress ? event.total : undefined;
        const loaded = event.type === HttpEventType.UploadProgress ? event.loaded : 0;
        return { kind: 'progress', percent: total ? Math.round((loaded / total) * 100) : 0 };
      }),
    );
  }

  /** Descarga un archivo por su clave de almacenamiento. */
  download(storageKey: string): Observable<Blob> {
    return this.api.getBlob(`files/download/${encodeURIComponent(storageKey)}`);
  }
}
