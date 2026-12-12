import { Observable } from 'rxjs';
import { EntryRule } from './entry-rule.model';

/** Reglas por motivo y sede de cada tipo de ingreso (`type_entry`) de la empresa activa. */
export abstract class EntryRuleRepository {
  abstract list(entryType: string): Observable<readonly EntryRule[]>;
  /** Crea la regla o reemplaza la que tiene el mismo id. */
  abstract save(entryType: string, rule: EntryRule): Observable<void>;
  abstract remove(entryType: string, id: string): Observable<void>;
}
