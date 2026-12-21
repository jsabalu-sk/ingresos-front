import { describe, expect, it, vi } from 'vitest';
import { applyFocus, betterCameras } from './camera';

function fakeTrack(capabilities: object) {
  const applyConstraints = vi.fn().mockResolvedValue(undefined);
  const track = { getCapabilities: () => capabilities, applyConstraints };
  return { track: track as unknown as MediaStreamTrack, applyConstraints };
}

describe('applyFocus', () => {
  it('pide enfoque y zoom en una sola llamada (otra anularía la primera)', async () => {
    const { track, applyConstraints } = fakeTrack({
      focusMode: ['manual', 'continuous'],
      zoom: { min: 1, max: 8 },
    });
    await applyFocus(track, 'continuous');
    expect(applyConstraints).toHaveBeenCalledTimes(1);
    expect(applyConstraints.mock.calls[0][0].advanced).toEqual([
      { focusMode: 'continuous' },
      { zoom: 2 },
    ]);
  });

  it('no pide nada si el equipo no tiene enfoque ni zoom', async () => {
    const { track, applyConstraints } = fakeTrack({});
    await applyFocus(track, 'continuous');
    expect(applyConstraints).not.toHaveBeenCalled();
  });
});

describe('betterCameras', () => {
  const camera = (deviceId: string, label: string) => ({
    kind: 'videoinput' as const,
    deviceId,
    label,
  });

  it('se queda con la actual si enfoca', () => {
    const devices = [camera('a', 'camera2 0, facing back'), camera('b', 'camera2 2, facing back')];
    expect(betterCameras(devices, { label: 'camera2 0, facing back', focuses: true })).toEqual([]);
  });

  it('si no enfoca, prueba las otras traseras y no la frontal', () => {
    const devices = [
      camera('a', 'camera2 2, facing back'),
      camera('b', 'camera2 1, facing front'),
      camera('c', 'camera2 0, facing back'),
    ];
    expect(betterCameras(devices, { label: 'camera2 2, facing back', focuses: false })).toEqual([
      'c',
    ]);
  });

  it('en iPhone prefiere la que cambia de lente sola', () => {
    const devices = [
      camera('a', 'Back Camera'),
      camera('b', 'Back Telephoto Camera'),
      camera('c', 'Back Triple Camera'),
    ];
    expect(betterCameras(devices, { label: 'Back Camera', focuses: false })).toEqual(['c']);
  });
});
