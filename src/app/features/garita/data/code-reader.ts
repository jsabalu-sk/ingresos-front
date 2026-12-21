import type { ReaderOptions } from 'zxing-wasm/reader';
import { sharpen } from './sharpen';

export interface ReadCode {
  readonly format: string;
  readonly text: string;
}

/** Lee los códigos visibles en una imagen (la modifica al realzarla). */
export type CodeReader = (image: ImageData) => Promise<readonly ReadCode[]>;

/** Lector propio del navegador (Chrome en Android); no está en los tipos de TypeScript. */
interface NativeDetector {
  detect(image: ImageData): Promise<readonly { format: string; rawValue: string }[]>;
}
interface NativeDetectorClass {
  new (options: { formats: readonly string[] }): NativeDetector;
  getSupportedFormats(): Promise<readonly string[]>;
}

// Se detectan también formatos que no se aceptan (ver `isTrustedFormat`), para poder decir qué se leyó.
const OPTIONS: ReaderOptions = {
  formats: ['QRCode', 'PDF417', 'DataMatrix', 'Aztec', 'AllLinear'],
  tryHarder: true,
};

/** Prueba el lector del navegador, luego zxing y luego zxing con la imagen realzada, hasta leer algo. */
export async function loadCodeReader(): Promise<CodeReader> {
  const [native, zxing] = await Promise.all([nativeReader(), zxingReader()]);
  return async (image) => {
    const direct = (await native?.(image)) ?? [];
    if (direct.length) return direct;
    const plain = await zxing(image);
    if (plain.length) return plain;
    sharpen(image);
    return zxing(image);
  };
}

/** ~1 MB: se carga solo al abrir la cámara; el .wasm se sirve desde la propia app, no de un CDN. */
async function zxingReader(): Promise<CodeReader> {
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

async function nativeReader(): Promise<CodeReader | null> {
  const Detector = (globalThis as { BarcodeDetector?: NativeDetectorClass }).BarcodeDetector;
  if (!Detector) return null;
  try {
    const formats = (await Detector.getSupportedFormats()).filter((format) => format !== 'unknown');
    if (!formats.length) return null;
    const detector = new Detector({ formats });
    return async (image) => {
      // Si falla (p. ej. aún se descarga en el equipo), queda zxing.
      const codes = await detector.detect(image).catch(() => []);
      return codes.map(({ format, rawValue }) => ({ format, text: rawValue }));
    };
  } catch {
    return null;
  }
}
