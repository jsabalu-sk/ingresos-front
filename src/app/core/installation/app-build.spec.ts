import { describe, expect, it } from 'vitest';
import { appBuild } from './app-build';

describe('appBuild', () => {
  const html = (main: string) =>
    `<link rel="stylesheet" href="styles-AB12.css"><noscript><link href="styles-AB12.css"></noscript>
     <script src="${main}" type="module"></script>`;

  it('identifica la versión sin importar el orden ni los repetidos', () => {
    expect(appBuild(html('main-X1.js'))).toBe('main-X1.js styles-AB12.css');
    expect(appBuild('https://x.pe/main-X1.js https://x.pe/styles-AB12.css')).toBe(
      appBuild(html('main-X1.js')),
    );
  });

  it('cambia al publicar otra versión', () => {
    expect(appBuild(html('main-X1.js'))).not.toBe(appBuild(html('main-X2.js')));
  });

  it('queda vacío sin archivos con hash', () => {
    expect(appBuild(html('main.js').replaceAll('-AB12', ''))).toBe('');
  });
});
