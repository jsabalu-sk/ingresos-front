/** Cámara trasera si existe, con resolución alta: el código del DNI es pequeño. */
const CAMERA: MediaStreamConstraints = {
  video: { facingMode: 'environment', width: { ideal: 2560 }, height: { ideal: 1440 } },
};

/** Lado mayor con que se analiza una foto. */
const PHOTO_MAX_SIDE = 2600;

/** Enfoque y zoom existen en los móviles pero no están en los tipos de TypeScript. */
type CameraCapabilities = MediaTrackCapabilities & {
  readonly focusMode?: readonly string[];
  readonly zoom?: { readonly min: number; readonly max: number };
};

export async function openCamera(): Promise<MediaStream> {
  // Sin HTTPS (salvo localhost) el navegador no expone la cámara.
  if (!navigator.mediaDevices) throw new Error('Cámara no disponible');
  const stream = await navigator.mediaDevices.getUserMedia(CAMERA);
  await tuneForCloseUp(stream.getVideoTracks()[0]);
  return stream;
}

/** Enfoque continuo y zoom 2x: permite leer desde más lejos, donde el móvil sí enfoca. */
async function tuneForCloseUp(track: MediaStreamTrack): Promise<void> {
  const { focusMode, zoom } = (track.getCapabilities?.() ?? {}) as CameraCapabilities;
  const settings: Record<string, unknown>[] = [];
  if (focusMode?.includes('continuous')) settings.push({ focusMode: 'continuous' });
  if (zoom && zoom.max > 1) settings.push({ zoom: Math.max(zoom.min, Math.min(2, zoom.max)) });
  for (const setting of settings) {
    // Es una mejora: si el equipo no la acepta, se sigue sin ella.
    await track
      .applyConstraints({ advanced: [setting as MediaTrackConstraintSet] })
      .catch(() => undefined);
  }
}

/** Zona del video que se ve en pantalla (`object-cover`), o null si aún no hay imagen. */
export function visibleFrame(video: HTMLVideoElement, canvas: HTMLCanvasElement): ImageData | null {
  const { videoWidth, videoHeight, clientWidth, clientHeight } = video;
  if (!videoWidth || !videoHeight || !clientWidth || !clientHeight) return null;
  const scale = Math.max(clientWidth / videoWidth, clientHeight / videoHeight);
  const width = Math.round(clientWidth / scale);
  const height = Math.round(clientHeight / scale);
  return draw(
    canvas,
    video,
    [(videoWidth - width) / 2, (videoHeight - height) / 2, width, height],
    width,
    height,
  );
}

/** La foto en dos tamaños: lo que no se lee en uno suele leerse en el otro. */
export async function photoImages(
  file: Blob,
  canvas: HTMLCanvasElement,
): Promise<readonly ImageData[]> {
  const photo = await createImageBitmap(file);
  const { width, height } = photo;
  const fit = Math.min(1, PHOTO_MAX_SIDE / Math.max(width, height));
  const images = [fit, fit / 2].map((scale) =>
    draw(
      canvas,
      photo,
      [0, 0, width, height],
      Math.round(width * scale),
      Math.round(height * scale),
    ),
  );
  photo.close();
  return images.filter((image) => image !== null);
}

function draw(
  canvas: HTMLCanvasElement,
  source: CanvasImageSource,
  [x, y, w, h]: readonly [number, number, number, number],
  width: number,
  height: number,
): ImageData | null {
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context?.drawImage(source, x, y, w, h, 0, 0, width, height);
  return context?.getImageData(0, 0, width, height) ?? null;
}
