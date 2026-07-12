export type ParticlesConfig = {
  count: number;
  trailLength: number;
  marginH: number;
  marginV: number;
  speedScale: number;
  brightness: number;
  occlusion: number;
  fadePower: number;
  focus: number;
  focusRange: number;
  colorSlow: string;
  colorMid: string;
  colorFast: string;
  maxColorSpeed: number;
};

export const PARTICLES_DEFAULTS: ParticlesConfig = {
  count: 40000,
  trailLength: 16,
  marginH: 0.3,
  marginV: 0.65,
  speedScale: 1,
  brightness: 1.25,
  occlusion: 0.6,
  fadePower: 0.5,
  focus: 0.85,
  focusRange: 7,
  colorSlow: '#3b0f70',
  colorMid: '#f4581c',
  colorFast: '#ffd97d',
  maxColorSpeed: 16,
};
