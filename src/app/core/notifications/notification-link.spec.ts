import { APP_PATHS } from '@core/config/app-paths';
import { internalPath } from './notification-link';

describe('internalPath', () => {
  it('acepta rutas internas', () => {
    expect(internalPath('/entry-trays/1?x=2')).toBe('/entry-trays/1?x=2');
  });

  it.each(['https://otro.com', '//otro.com', '/\\otro.com', 'javascript:alert(1)', '', null])(
    'rechaza %s',
    (url) => expect(internalPath(url)).toBe(APP_PATHS.home),
  );
});
