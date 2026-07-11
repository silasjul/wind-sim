export type CanopyConfig = {
  span: number;
  chord: number;
  cells: number;
  arcAngle: number;
  thickness: number;
  camber: number;
  bulge: number;
  tipChord: number;
  pitch: number;
  topColor: string;
  bottomColor: string;
  wireframe: boolean;
};

export const CANOPY_DEFAULTS: CanopyConfig = {
  span: 8.5,
  chord: 2.6,
  cells: 38,
  arcAngle: 95,
  thickness: 0.17,
  camber: 0.05,
  bulge: 0.5,
  tipChord: 0.38,
  pitch: 5,
  topColor: '#ff6a00',
  bottomColor: '#e9e9f0',
  wireframe: false,
};
