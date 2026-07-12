import { Vector3 } from 'three';
import { SimplexNoise } from 'three/examples/jsm/math/SimplexNoise.js';

const simplex = new SimplexNoise();

export function noise1(t: number): number {
  return simplex.noise(t, 17.31);
}

const O1 = 31.7;
const O2 = -43.3;

function psiX(x: number, y: number, z: number): number {
  return simplex.noise3d(x, y, z);
}
function psiY(x: number, y: number, z: number): number {
  return simplex.noise3d(x + O1, y + O1, z - O1);
}
function psiZ(x: number, y: number, z: number): number {
  return simplex.noise3d(x + O2, y - O2, z + O2);
}

export function snoise3(x: number, y: number, z: number): number {
  return simplex.noise3d(x, y, z);
}

export function noiseVec3(out: Vector3, x: number, y: number, z: number): void {
  out.set(psiX(x, y, z), psiY(x, y, z), psiZ(x, y, z));
}

export function curl3(
  out: Vector3,
  x: number,
  y: number,
  z: number,
  eps: number
): void {
  const inv2e = 1 / (2 * eps);

  const dZdy = (psiZ(x, y + eps, z) - psiZ(x, y - eps, z)) * inv2e;
  const dYdz = (psiY(x, y, z + eps) - psiY(x, y, z - eps)) * inv2e;
  const dXdz = (psiX(x, y, z + eps) - psiX(x, y, z - eps)) * inv2e;
  const dZdx = (psiZ(x + eps, y, z) - psiZ(x - eps, y, z)) * inv2e;
  const dYdx = (psiY(x + eps, y, z) - psiY(x - eps, y, z)) * inv2e;
  const dXdy = (psiX(x, y + eps, z) - psiX(x, y - eps, z)) * inv2e;

  out.set(dZdy - dYdz, dXdz - dZdx, dYdx - dXdy);
}
