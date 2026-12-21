/** Resolución alta: el código del DNI es pequeño. */
const SIZE = { width: { ideal: 2560 }, height: { ideal: 1440 } } as const;

/** Se lee desde más lejos, donde el móvil sí enfoca. */
const ZOOM = 2;

/** Lo que tarda en enfocar al tocar, antes de volver al enfoque continuo. */
const TAP_FOCUS_MS = 2000;

/** iPhone: cámaras que cambian solas al lente que enfoca de cerca. */
const CLOSE_UP_CAMERA = /triple|dual wide|doble gran angular/i;
const BACK_CAMERA = /back|rear|environment|trasera|posterior/i;

/** Enfoque y zoom existen en los móviles pero no están en los tipos de TypeScript. */
type CameraCapabilities = MediaTrackCapabilities & {
  readonly focusMode?: readonly string[];
  readonly zoom?: { readonly min: number; readonly max: number };
};

const videoTrack = (stream: MediaStream): MediaStreamTrack => stream.getVideoTracks()[0];
const capabilities = (track: MediaStreamTrack): CameraCapabilities =>
  (track.getCapabilities?.() ?? {}) as CameraCapabilities;
const focuses = (stream: MediaStream): boolean =>
  !!capabilities(videoTrack(stream)).focusMode?.includes('continuous');
const stopStream = (stream: MediaStream): void => stream.getTracks().forEach((t) => t.stop());

/** Abre la cámara trasera que mejor enfoca de cerca, ya con enfoque continuo y zoom. */
export async function openCamera(): Promise<MediaStream> {
  // Sin HTTPS (salvo localhost) el navegador no expone la cámara.
  if (!navigator.mediaDevices) throw new Error('Cámara no disponible');
  const first = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: 'environment', ...SIZE },
  });
  const stream = await preferCloseUp(first);
  await applyFocus(videoTrack(stream), 'continuous');
  return stream;
}

/** Otras cámaras traseras que conviene probar, en orden; vacío si la actual ya sirve. */
export function betterCameras(
  devices: readonly Pick<MediaDeviceInfo, 'kind' | 'label' | 'deviceId'>[],
  current: { readonly label: string; readonly focuses: boolean },
): readonly string[] {
  if (current.focuses || CLOSE_UP_CAMERA.test(current.label)) return [];
  const others = devices.filter(
    (d) => d.kind === 'videoinput' && d.label !== current.label && BACK_CAMERA.test(d.label),
  );
  const closeUp = others.filter((d) => CLOSE_UP_CAMERA.test(d.label));
  return (closeUp.length ? closeUp : others).map((d) => d.deviceId);
}

/** Cambia de cámara solo si la elegida por el navegador no enfoca y otra trasera sí. */
async function preferCloseUp(first: MediaStream): Promise<MediaStream> {
  const { label } = videoTrack(first);
  // Los nombres de las cámaras solo se ven después de dar el permiso.
  const devices = await navigator.mediaDevices.enumerateDevices().catch(() => []);
  const candidates = betterCameras(devices, { label, focuses: focuses(first) });
  if (!candidates.length) return first;

  const { deviceId: firstId } = videoTrack(first).getSettings();
  const open = (deviceId: string) =>
    navigator.mediaDevices.getUserMedia({ video: { deviceId: { exact: deviceId }, ...SIZE } });
  // Muchos móviles no abren dos cámaras a la vez.
  stopStream(first);
  for (const deviceId of candidates) {
    const stream = await open(deviceId).catch(() => null);
    if (!stream) continue;
    if (focuses(stream) || CLOSE_UP_CAMERA.test(videoTrack(stream).label)) return stream;
    stopStream(stream);
  }
  return firstId
    ? open(firstId)
    : navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', ...SIZE } });
}

/** Aplica enfoque y zoom juntos: cada `applyConstraints` reemplaza al anterior. */
export async function applyFocus(
  track: MediaStreamTrack,
  mode: 'continuous' | 'single-shot',
  point?: { readonly x: number; readonly y: number },
): Promise<void> {
  const { focusMode, zoom } = capabilities(track);
  const advanced: Record<string, unknown>[] = [];
  if (focusMode?.includes(mode)) advanced.push({ focusMode: mode });
  if (point) advanced.push({ pointsOfInterest: [point] });
  if (zoom && zoom.max > 1) advanced.push({ zoom: Math.max(zoom.min, Math.min(ZOOM, zoom.max)) });
  if (!advanced.length) return;
  // Es una mejora: si el equipo no la acepta, se sigue sin ella.
  await track
    .applyConstraints({ ...SIZE, advanced: advanced as MediaTrackConstraintSet[] })
    .catch(() => undefined);
}

/** Enfoca en el punto tocado (0 a 1 en cada eje) y luego vuelve al enfoque continuo. */
export async function focusAt(
  stream: MediaStream,
  point: { readonly x: number; readonly y: number },
): Promise<void> {
  const track = videoTrack(stream);
  if (!capabilities(track).focusMode?.includes('single-shot')) return;
  await applyFocus(track, 'single-shot', point);
  await new Promise((resolve) => setTimeout(resolve, TAP_FOCUS_MS));
  if (track.readyState === 'live') await applyFocus(track, 'continuous');
}

/** Datos de la cámara en uso, para saber por qué no lee en un equipo. */
export function describeCamera(stream: MediaStream): string {
  const settings = videoTrack(stream).getSettings() as MediaTrackSettings & {
    readonly focusMode?: string;
    readonly zoom?: number;
  };
  return [
    videoTrack(stream).label || 'cámara sin nombre',
    `${settings.width}×${settings.height}`,
    `zoom ${settings.zoom ?? 'no'}`,
    `enfoque ${settings.focusMode ?? 'no'}`,
    'BarcodeDetector' in globalThis ? 'lector del equipo' : 'lector zxing',
  ].join(' · ');
}

/** Zona del video que se ve en pantalla (`object-cover`), girada `degrees`; null si aún no hay imagen. */
export function visibleFrame(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
  degrees = 0,
): ImageData | null {
  const { videoWidth, videoHeight, clientWidth, clientHeight } = video;
  if (!videoWidth || !videoHeight || !clientWidth || !clientHeight) return null;
  const scale = Math.max(clientWidth / videoWidth, clientHeight / videoHeight);
  const width = Math.round(clientWidth / scale);
  const height = Math.round(clientHeight / scale);
  // Cambiar el tamaño también limpia el lienzo y su giro.
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return null;
  context.translate(width / 2, height / 2);
  context.rotate((degrees * Math.PI) / 180);
  context.drawImage(video, -videoWidth / 2, -videoHeight / 2);
  return context.getImageData(0, 0, width, height);
}
