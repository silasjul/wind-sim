export type EnvironmentConfig = {
  enabled: boolean;
  background: boolean;
  intensity: number;
  backgroundIntensity: number;
  blur: number;
  rotation: number;
};

export const ENVIRONMENT_DEFAULTS: EnvironmentConfig = {
  enabled: true,
  background: true,
  intensity: 1,
  backgroundIntensity: 0.8,
  blur: 0,
  rotation: 39,
};
