export type SceneConfig = {
  bloom: boolean;
  bloomIntensity: number;
  bloomThreshold: number;
  bloomRadius: number;
  timeScale: number;
};

export const SCENE_DEFAULTS: SceneConfig = {
  bloom: true,
  bloomIntensity: 1.3,
  bloomThreshold: 0.15,
  bloomRadius: 0.75,
  timeScale: 1,
};
