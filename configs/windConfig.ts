export type WindConfig = {
  speed: number;
  direction: number;
  shear: number;
  gustStrength: number;
  gustFrequency: number;
  turbulence: number;
  turbulenceScale: number;
  lift: number;
  tipSpill: number;
  tipVortex: number;
  vortexCore: number;
  obstacleSize: number;
  wakeTurbulence: number;
  wakeDeficit: number;
};

export const WIND_DEFAULTS: WindConfig = {
  speed: 8,
  direction: 0,
  shear: 0.15,
  gustStrength: 0.12,
  gustFrequency: 0.1,
  turbulence: 0.04,
  turbulenceScale: 0.25,
  lift: 1,
  tipSpill: 1,
  tipVortex: 0.9,
  vortexCore: 0.3,
  obstacleSize: 1,
  wakeTurbulence: 1,
  wakeDeficit: 0.45,
};
