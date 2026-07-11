import { useEffect } from 'react';
import { useControls } from 'leva';
import { CANOPY_DEFAULTS } from '@/configs/canopyConfig';
import { useLevaStore } from '@/stores/levaStore';

export function useCanopyTweaks() {
  const setConfig = useLevaStore((s) => s.setCanopy);

  const {
    span,
    chord,
    cells,
    arcAngle,
    thickness,
    camber,
    bulge,
    tipChord,
    pitch,
    topColor,
    bottomColor,
    wireframe,
  } = useControls(
    'Canopy',
    {
      span: { value: CANOPY_DEFAULTS.span, min: 4, max: 14, step: 0.1 },
      chord: { value: CANOPY_DEFAULTS.chord, min: 1, max: 4, step: 0.05 },
      cells: { value: CANOPY_DEFAULTS.cells, min: 10, max: 60, step: 1 },
      arcAngle: { value: CANOPY_DEFAULTS.arcAngle, min: 40, max: 140, step: 1, label: 'arc angle (°)' },
      thickness: { value: CANOPY_DEFAULTS.thickness, min: 0.08, max: 0.3, step: 0.005 },
      camber: { value: CANOPY_DEFAULTS.camber, min: 0, max: 0.12, step: 0.005 },
      bulge: { value: CANOPY_DEFAULTS.bulge, min: 0, max: 1, step: 0.01, label: 'cell bulge' },
      tipChord: { value: CANOPY_DEFAULTS.tipChord, min: 0.15, max: 0.8, step: 0.01, label: 'tip chord' },
      pitch: { value: CANOPY_DEFAULTS.pitch, min: -10, max: 25, step: 0.5, label: 'pitch / AoA (°)' },
      topColor: { value: CANOPY_DEFAULTS.topColor, label: 'top color' },
      bottomColor: { value: CANOPY_DEFAULTS.bottomColor, label: 'bottom color' },
      wireframe: CANOPY_DEFAULTS.wireframe,
    },
    { collapsed: true }
  );

  useEffect(() => {
    setConfig({
      span,
      chord,
      cells,
      arcAngle,
      thickness,
      camber,
      bulge,
      tipChord,
      pitch,
      topColor,
      bottomColor,
      wireframe,
    });
  }, [
    setConfig,
    span,
    chord,
    cells,
    arcAngle,
    thickness,
    camber,
    bulge,
    tipChord,
    pitch,
    topColor,
    bottomColor,
    wireframe,
  ]);
}
