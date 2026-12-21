import type { ReaderOptions } from 'zxing-wasm/reader';
import { DNI_CODE_FORMATS } from './dni-code';

export interface ReadCode {
  readonly format: string;
  readonly text: string;
}

/** Lee los códigos visibles en una imagen. */
export type CodeReader = (image: ImageData) => Promise<readonly ReadCode[]>;

const OPTIONS: ReaderOptions = { formats: [...DNI_CODE_FORMATS], tryHarder: true };

/** Carga el lector (~1 MB) solo al abrir la cámara; el .wasm se sirve desde la propia app, no de un CDN. */
export async function loadCodeReader(): Promise<CodeReader> {
  const { prepareZXingModule, readBarcodes } = await import('zxing-wasm/reader');
  await prepareZXingModule({
    overrides: {
      locateFile: (path: string, prefix: string) =>
        path.endsWith('.wasm') ? new URL(`wasm/${path}`, document.baseURI).href : prefix + path,
    },
    fireImmediately: true,
  });
  return async (image) =>
    (await readBarcodes(image, OPTIONS))
      .filter((code) => code.isValid)
      .map(({ format, text }) => ({ format, text }));
}
