import { useEffect } from 'react';
import { useControls } from 'leva';
import { WIND_DEFAULTS } from '@/configs/windConfig';
import { useLevaStore } from '@/stores/levaStore';

export function useWindTweaks() {
  const setConfig = useLevaStore((s) => s.setWind);

  const {
    speed,
    direction,
    shear,
    gustStrength,
    gustFrequency,
    turbulence,
    turbulenceScale,
    lift,
    tipSpill,
    tipVortex,
    vortexCore,
    obstacleSize,
    wakeTurbulence,
    wakeDeficit,
  } = useControls(
    'Wind',
    {
      speed: { value: WIND_DEFAULTS.speed, min: 0, max: 25, step: 0.1, label: 'speed (m/s)' },
      direction: { value: WIND_DEFAULTS.direction, min: -180, max: 180, step: 1, label: 'direction (°)' },
      shear: { value: WIND_DEFAULTS.shear, min: 0, max: 0.6, step: 0.01, label: 'wind shear' },
      gustStrength: { value: WIND_DEFAULTS.gustStrength, min: 0, max: 1, step: 0.01, label: 'gust strength' },
      gustFrequency: { value: WIND_DEFAULTS.gustFrequency, min: 0.01, max: 1, step: 0.01, label: 'gust frequency' },
      turbulence: { value: WIND_DEFAULTS.turbulence, min: 0, max: 1, step: 0.01 },
      turbulenceScale: { value: WIND_DEFAULTS.turbulenceScale, min: 0.05, max: 1, step: 0.01, label: 'turb. scale' },
      lift: { value: WIND_DEFAULTS.lift, min: 0, max: 2, step: 0.01, label: 'lift multiplier' },
      tipSpill: { value: WIND_DEFAULTS.tipSpill, min: -2, max: 5, step: 0.01, label: 'tip spill' },
      tipVortex: { value: WIND_DEFAULTS.tipVortex, min: 0, max: 2, step: 0.01, label: 'tip vortices' },
      vortexCore: { value: WIND_DEFAULTS.vortexCore, min: 0.05, max: 1, step: 0.01, label: 'vortex core' },
      obstacleSize: { value: WIND_DEFAULTS.obstacleSize, min: 0, max: 1.5, step: 0.01, label: 'obstacle size' },
      wakeTurbulence: { value: WIND_DEFAULTS.wakeTurbulence, min: 0, max: 3, step: 0.01, label: 'wake turbulence' },
      wakeDeficit: { value: WIND_DEFAULTS.wakeDeficit, min: 0, max: 1, step: 0.01, label: 'wake deficit' },
    },
    { collapsed: true }
  );

  useEffect(() => {
    setConfig({
      speed,
      direction,
      shear,
      gustStrength,
      gustFrequency,
      turbulence,
      turbulenceScale,
      lift,
      tipSpill,
      tipVortex,
      vortexCore,
      obstacleSize,
      wakeTurbulence,
      wakeDeficit,
    });
  }, [
    setConfig,
    speed,
    direction,
    shear,
    gustStrength,
    gustFrequency,
    turbulence,
    turbulenceScale,
    lift,
    tipSpill,
    tipVortex,
    vortexCore,
    obstacleSize,
    wakeTurbulence,
    wakeDeficit,
  ]);
}
