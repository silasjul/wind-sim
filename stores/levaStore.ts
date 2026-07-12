import { create } from 'zustand';
import { WIND_DEFAULTS, type WindConfig } from '@/configs/windConfig';
import { CANOPY_DEFAULTS, type CanopyConfig } from '@/configs/canopyConfig';
import {
  PARTICLES_DEFAULTS,
  type ParticlesConfig,
} from '@/configs/particlesConfig';
import { SCENE_DEFAULTS, type SceneConfig } from '@/configs/sceneConfig';
import {
  ENVIRONMENT_DEFAULTS,
  type EnvironmentConfig,
} from '@/configs/environmentConfig';
import {
  GLASS_CARD_DEFAULTS,
  type GlassCardConfig,
} from '@/configs/glassCardConfig';

interface LevaState {
  wind: WindConfig;
  setWind: (wind: WindConfig) => void;
  canopy: CanopyConfig;
  setCanopy: (canopy: CanopyConfig) => void;
  particles: ParticlesConfig;
  setParticles: (particles: ParticlesConfig) => void;
  scene: SceneConfig;
  setScene: (scene: SceneConfig) => void;
  environment: EnvironmentConfig;
  setEnvironment: (environment: EnvironmentConfig) => void;
  glassCard: GlassCardConfig;
  setGlassCard: (glassCard: GlassCardConfig) => void;
}

export const useLevaStore = create<LevaState>((set) => ({
  wind: WIND_DEFAULTS,
  setWind: (wind) => set({ wind }),
  canopy: CANOPY_DEFAULTS,
  setCanopy: (canopy) => set({ canopy }),
  particles: PARTICLES_DEFAULTS,
  setParticles: (particles) => set({ particles }),
  scene: SCENE_DEFAULTS,
  setScene: (scene) => set({ scene }),
  environment: ENVIRONMENT_DEFAULTS,
  setEnvironment: (environment) => set({ environment }),
  glassCard: GLASS_CARD_DEFAULTS,
  setGlassCard: (glassCard) => set({ glassCard }),
}));
