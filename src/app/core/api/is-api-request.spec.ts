import { HttpRequest } from '@angular/common/http';
import { isApiRequest } from './is-api-request';

const get = (url: string) => new HttpRequest('GET', url);

describe('isApiRequest', () => {
  it('acepta las rutas del backend', () => {
    expect(isApiRequest(get('/api/systems/companies'), '/api')).toBe(true);
    expect(isApiRequest(get('https://back.com/api/x'), 'https://back.com/api/')).toBe(true);
  });

  it('rechaza otros dominios y rutas parecidas', () => {
    expect(isApiRequest(get('https://otro.com/api/x'), '/api')).toBe(false);
    expect(isApiRequest(get('/apix/x'), '/api')).toBe(false);
    expect(isApiRequest(get('icons/search.svg'), '/api')).toBe(false);
  });
});
