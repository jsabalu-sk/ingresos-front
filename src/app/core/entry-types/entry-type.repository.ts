import { Observable } from 'rxjs';
import { EntryTypeConfig } from './entry-type.model';

/** Tipos de ingreso configurados por la empresa activa. */
export abstract class EntryTypeRepository {
  /** Tipos sin documentos ni motivos (no consulta el backend): nombre, secciones, quién completa. */
  abstract list(): Observable<readonly EntryTypeConfig[]>;
  /** Un tipo completo, con documentos y motivos; null si no existe. */
  abstract get(value: string): Observable<EntryTypeConfig | null>;
  /** Solo los motivos del tipo (Nueva solicitud). */
  abstract motives(value: string): Observable<readonly string[]>;
  /** Guarda un tipo existente (se reconoce por `value`). */
  abstract save(type: EntryTypeConfig): Observable<void>;
  /** Vuelve un tipo a su configuración inicial. */
  abstract reset(value: string): Observable<void>;
}
