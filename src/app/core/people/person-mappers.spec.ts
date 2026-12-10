import { toCustomerDto, toPerson } from './person-mappers';

describe('person-mappers', () => {
  it('lee la persona con los nombres del backend', () => {
    expect(
      toPerson({
        type_document: 'DNI',
        document_number: '70000001',
        first_name: 'Ana',
        paternal_last_name: 'Torres',
        maternal_last_name: 'Rojas',
      }),
    ).toEqual({
      tipoDocumento: 'DNI',
      numeroDocumento: '70000001',
      nombre: 'Ana',
      apellidoPaterno: 'Torres',
      apellidoMaterno: 'Rojas',
    });
  });

  it('arma el customer sin espacios sobrantes', () => {
    expect(
      toCustomerDto({
        tipoDocumento: 'DNI',
        numeroDocumento: ' 70000001 ',
        nombre: ' Ana ',
        apellidoPaterno: 'Torres ',
        apellidoMaterno: ' Rojas',
      }),
    ).toEqual({
      type_document: 'DNI',
      document_number: '70000001',
      first_name: 'Ana',
      paternal_last_name: 'Torres',
      maternal_last_name: 'Rojas',
    });
  });
});
