import { useEffect } from 'react';
import { useControls } from 'leva';
import { SCENE_DEFAULTS } from '@/configs/sceneConfig';
import { useLevaStore } from '@/stores/levaStore';

export function useSceneTweaks() {
  const setConfig = useLevaStore((s) => s.setScene);

  const { bloom, bloomIntensity, bloomThreshold, bloomRadius, timeScale } =
    useControls(
      'Scene',
      {
        bloom: SCENE_DEFAULTS.bloom,
        bloomIntensity: { value: SCENE_DEFAULTS.bloomIntensity, min: 0, max: 4, step: 0.05, label: 'bloom intensity' },
        bloomThreshold: { value: SCENE_DEFAULTS.bloomThreshold, min: 0, max: 1, step: 0.01, label: 'bloom threshold' },
        bloomRadius: { value: SCENE_DEFAULTS.bloomRadius, min: 0, max: 1, step: 0.01, label: 'bloom radius' },
        timeScale: { value: SCENE_DEFAULTS.timeScale, min: 0, max: 3, step: 0.05, label: 'time scale' },
      },
      { collapsed: true }
    );

  useEffect(() => {
    setConfig({ bloom, bloomIntensity, bloomThreshold, bloomRadius, timeScale });
  }, [setConfig, bloom, bloomIntensity, bloomThreshold, bloomRadius, timeScale]);
}
