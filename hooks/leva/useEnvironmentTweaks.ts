import { useEffect } from 'react';
import { useControls } from 'leva';
import { ENVIRONMENT_DEFAULTS, type EnvironmentConfig } from '@/configs/environmentConfig';
import { useLevaStore } from '@/stores/levaStore';

/** Write environment values back through Leva so the panel and external UIs stay in sync. */
export const setEnvironmentControls: {
  current: ((values: Partial<EnvironmentConfig>) => void) | null;
} = { current: null };

export function useEnvironmentTweaks() {
  const setConfig = useLevaStore((s) => s.setEnvironment);

  const [cfg, set] = useControls(
    'Environment',
    () => ({
      enabled: ENVIRONMENT_DEFAULTS.enabled,
      background: ENVIRONMENT_DEFAULTS.background,
      intensity: { value: ENVIRONMENT_DEFAULTS.intensity, min: 0, max: 5, step: 0.05, label: 'light intensity' },
      backgroundIntensity: { value: ENVIRONMENT_DEFAULTS.backgroundIntensity, min: 0, max: 5, step: 0.05, label: 'bg intensity' },
      blur: { value: ENVIRONMENT_DEFAULTS.blur, min: 0, max: 1, step: 0.01, label: 'bg blur' },
      rotation: { value: ENVIRONMENT_DEFAULTS.rotation, min: 0, max: 360, step: 1, label: 'rotation (°)' },
    }),
    { collapsed: true }
  );

  useEffect(() => {
    setEnvironmentControls.current = set as (values: Partial<EnvironmentConfig>) => void;
    return () => {
      setEnvironmentControls.current = null;
    };
  }, [set]);

  useEffect(() => {
    setConfig(cfg as EnvironmentConfig);
  }, [setConfig, cfg]);
}
