import { useEffect } from 'react';
import { useControls } from 'leva';
import { PARTICLES_DEFAULTS } from '@/configs/particlesConfig';
import { useLevaStore } from '@/stores/levaStore';

export function useParticlesTweaks() {
  const setConfig = useLevaStore((s) => s.setParticles);

  const {
    count,
    trailLength,
    marginH,
    marginV,
    speedScale,
    brightness,
    occlusion,
    fadePower,
    focus,
    focusRange,
    colorSlow,
    colorMid,
    colorFast,
    maxColorSpeed,
  } = useControls(
    'Particles',
    {
      count: { value: PARTICLES_DEFAULTS.count, min: 4096, max: 150000, step: 512 },
      trailLength: { value: PARTICLES_DEFAULTS.trailLength, min: 2, max: 32, step: 1, label: 'trail length' },
      marginH: { value: PARTICLES_DEFAULTS.marginH, min: 0.55, max: 2.5, step: 0.01, label: 'width margin' },
      marginV: { value: PARTICLES_DEFAULTS.marginV, min: 0.15, max: 1.5, step: 0.01, label: 'height margin' },
      speedScale: { value: PARTICLES_DEFAULTS.speedScale, min: 0.1, max: 3, step: 0.05, label: 'flow speed' },
      brightness: { value: PARTICLES_DEFAULTS.brightness, min: 0.1, max: 4, step: 0.05 },
      occlusion: { value: PARTICLES_DEFAULTS.occlusion, min: 0, max: 1, step: 0.01, label: 'sky occlusion' },
      fadePower: { value: PARTICLES_DEFAULTS.fadePower, min: 0.5, max: 3, step: 0.05, label: 'trail fade' },
      focus: { value: PARTICLES_DEFAULTS.focus, min: 0, max: 1, step: 0.01, label: 'depth focus' },
      focusRange: { value: PARTICLES_DEFAULTS.focusRange, min: 2, max: 30, step: 0.5, label: 'focus range (m)' },
      colorSlow: { value: PARTICLES_DEFAULTS.colorSlow, label: 'slow color' },
      colorMid: { value: PARTICLES_DEFAULTS.colorMid, label: 'mid color' },
      colorFast: { value: PARTICLES_DEFAULTS.colorFast, label: 'fast color' },
      maxColorSpeed: { value: PARTICLES_DEFAULTS.maxColorSpeed, min: 1, max: 40, step: 0.5, label: 'max color speed' },
    },
    { collapsed: true }
  );

  useEffect(() => {
    setConfig({
      count,
      trailLength,
      marginH,
      marginV,
      speedScale,
      brightness,
      occlusion,
      fadePower,
      focus,
      focusRange,
      colorSlow,
      colorMid,
      colorFast,
      maxColorSpeed,
    });
  }, [
    setConfig,
    count,
    trailLength,
    marginH,
    marginV,
    speedScale,
    brightness,
    occlusion,
    fadePower,
    focus,
    focusRange,
    colorSlow,
    colorMid,
    colorFast,
    maxColorSpeed,
  ]);
}
