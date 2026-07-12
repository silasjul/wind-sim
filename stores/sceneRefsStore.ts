import { create } from 'zustand';
import type { Object3D } from 'three';

interface SceneRefsState {
  particles: Object3D | null;
  setParticles: (particles: Object3D | null) => void;
}

export const useSceneRefs = create<SceneRefsState>((set) => ({
  particles: null,
  setParticles: (particles) => set({ particles }),
}));
