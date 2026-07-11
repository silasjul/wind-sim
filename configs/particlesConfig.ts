export type ParticlesConfig = {
  count: number;
  trailLength: number;
  marginH: number;
  marginV: number;
  speedScale: number;
  brightness: number;
  fadePower: number;
  focus: number;
  focusRange: number;
  colorSlow: string;
  colorMid: string;
  colorFast: string;
  maxColorSpeed: number;
};

export const PARTICLES_DEFAULTS: ParticlesConfig = {
  count: 50176,
  trailLength: 16,
  marginH: 0.3,
  marginV: 0.65,
  speedScale: 1,
  brightness: 0.2,
  fadePower: 1.4,
  focus: 0.85,
  focusRange: 7,
  colorSlow: '#1e6cff',
  colorMid: '#00ffe1',
  colorFast: '#ff3df5',
  maxColorSpeed: 16,
};
