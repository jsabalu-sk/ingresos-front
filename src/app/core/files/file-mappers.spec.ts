import { toStoredFile } from './file-mappers';

describe('file mappers', () => {
  it('convierte la respuesta real de files/upload', () => {
    expect(
      toStoredFile({
        file_id: 'e999',
        url_storage: '1b14.pdf',
        url_name: 'prueba-front.pdf',
        category: 'DOCUMENTO',
        type_document: 'DOKI',
      }),
    ).toEqual({ id: 'e999', storageKey: '1b14.pdf', nombre: 'prueba-front.pdf' });
  });
});
