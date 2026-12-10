import { Observable } from 'rxjs';
import { EntryTypeConfig } from './entry-type.model';

/** Tipos de ingreso configurados por la empresa activa. */
export abstract class EntryTypeRepository {
  abstract list(): Observable<readonly EntryTypeConfig[]>;
  /** Guarda un tipo existente (se reconoce por `value`). */
  abstract save(type: EntryTypeConfig): Observable<void>;
  /** Vuelve un tipo a su configuración inicial. */
  abstract reset(value: string): Observable<void>;
}
