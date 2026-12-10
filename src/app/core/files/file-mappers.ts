import { isJson, text } from '@core/data/json-utils';
import { StoredFile } from './file.model';

// POST /files/upload → { file_id, url_storage, url_name, category, type_document, created_at }
export function toStoredFile(dto: unknown): StoredFile {
  const data = isJson(dto) ? dto : {};
  return {
    id: text(data['file_id']) ?? '',
    storageKey: text(data['url_storage']) ?? '',
    nombre: text(data['url_name']) ?? '',
  };
}
