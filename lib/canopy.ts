import { BufferAttribute, BufferGeometry, Color } from 'three';
import type { CanopyConfig } from '@/configs/canopyConfig';

export function arcRadius(span: number, arcAngleDeg: number): number {
  return span / ((arcAngleDeg * Math.PI) / 180);
}

export function chordAt(chord: number, tipChord: number, u: number): number {
  const e = Math.sqrt(Math.max(0, 1 - u * u));
  return chord * (tipChord + (1 - tipChord) * e);
}

export function zShiftAt(chord: number, tipChord: number, u: number): number {
  return 0.4 * (chord - chordAt(chord, tipChord, u));
}

const CAMBER_POS = 0.4;

function thicknessAt(t: number, x: number): number {
  const sx = Math.sqrt(x);
  return (
    5 *
    t *
    (0.2969 * sx - 0.126 * x - 0.3516 * x * x + 0.2843 * x * x * x - 0.1015 * x * x * x * x)
  );
}

export function camberAt(m: number, x: number): number {
  const p = CAMBER_POS;
  if (x < p) return (m / (p * p)) * (2 * p * x - x * x);
  return (m / ((1 - p) * (1 - p))) * (1 - 2 * p + 2 * p * x - x * x);
}

type Profile = { px: number[]; py: number[]; isTop: boolean[] };

function buildProfile(thickness: number, camber: number, k: number): Profile {
  const px: number[] = [];
  const py: number[] = [];
  const isTop: boolean[] = [];
  for (let i = 0; i <= k; i++) {
    const x = 0.5 * (1 + Math.cos((Math.PI * i) / k));
    px.push(x);
    py.push(camberAt(camber, x) + thicknessAt(thickness, x));
    isTop.push(true);
  }
  for (let i = 1; i < k; i++) {
    const x = 0.5 * (1 - Math.cos((Math.PI * i) / k));
    px.push(x);
    py.push(camberAt(camber, x) - thicknessAt(thickness, x));
    isTop.push(false);
  }
  return { px, py, isTop };
}

const SEGS_PER_CELL = 4;
const PROFILE_K = 12;
const LE_BAND = 0.035;
const DARK = new Color('#101014');

export function buildCanopyGeometry(cfg: CanopyConfig): BufferGeometry {
  const profile = buildProfile(cfg.thickness, cfg.camber, PROFILE_K);
  const m = profile.px.length;
  const nSt = cfg.cells * SEGS_PER_CELL + 1;

  const R = arcRadius(cfg.span, cfg.arcAngle);
  const halfAngle = (cfg.arcAngle * Math.PI) / 360;

  const topC = new Color(cfg.topColor);
  const bottomC = new Color(cfg.bottomColor);
  const capC = bottomC.clone().multiplyScalar(0.7);

  const pitchRad = (cfg.pitch * Math.PI) / 180;
  const cosP = Math.cos(pitchRad);
  const sinP = Math.sin(pitchRad);

  const vertCount = nSt * m + 2;
  const positions = new Float32Array(vertCount * 3);
  const colors = new Float32Array(vertCount * 3);

  for (let j = 0; j < nSt; j++) {
    const u = (2 * j) / (nSt - 1) - 1;
    const phi = u * halfAngle;
    const cx = R * Math.sin(phi);
    const cy = R * (Math.cos(phi) - 1);
    const cz = zShiftAt(cfg.chord, cfg.tipChord, u);
    const upX = Math.sin(phi);
    const upY = Math.cos(phi);
    const c = chordAt(cfg.chord, cfg.tipChord, u);

    const cellFrac = (((u + 1) / 2) * cfg.cells) % 1;
    const bulgeScale = 1 + cfg.bulge * 0.35 * Math.pow(Math.sin(Math.PI * cellFrac), 0.7);
    const ribDist = Math.min(cellFrac, 1 - cellFrac);
    const ribFactor = ribDist < 0.12 ? 0.78 + 0.22 * (ribDist / 0.12) : 1;

    for (let i = 0; i < m; i++) {
      const px = profile.px[i];
      const h = profile.py[i] * c * bulgeScale;
      const chordOff = (px - 0.25) * c;
      const up = chordOff * sinP + h * cosP;
      const o = (j * m + i) * 3;
      positions[o] = cx + upX * up;
      positions[o + 1] = cy + upY * up;
      positions[o + 2] = cz + chordOff * cosP - h * sinP;

      const base = px < LE_BAND ? DARK : profile.isTop[i] ? topC : bottomC;
      const f = px < LE_BAND ? 1 : ribFactor;
      colors[o] = base.r * f;
      colors[o + 1] = base.g * f;
      colors[o + 2] = base.b * f;
    }
  }

  const capL = nSt * m;
  const capR = nSt * m + 1;
  for (const [cap, j] of [
    [capL, 0],
    [capR, nSt - 1],
  ] as const) {
    let sx = 0;
    let sy = 0;
    let sz = 0;
    for (let i = 0; i < m; i++) {
      const o = (j * m + i) * 3;
      sx += positions[o];
      sy += positions[o + 1];
      sz += positions[o + 2];
    }
    const o = cap * 3;
    positions[o] = sx / m;
    positions[o + 1] = sy / m;
    positions[o + 2] = sz / m;
    colors[o] = capC.r;
    colors[o + 1] = capC.g;
    colors[o + 2] = capC.b;
  }

  const indices = new Uint32Array((nSt - 1) * m * 6 + 2 * m * 3);
  let k = 0;
  for (let j = 0; j < nSt - 1; j++) {
    for (let i = 0; i < m; i++) {
      const i2 = (i + 1) % m;
      const a = j * m + i;
      const b = j * m + i2;
      const c = (j + 1) * m + i;
      const d = (j + 1) * m + i2;
      indices[k++] = a;
      indices[k++] = c;
      indices[k++] = b;
      indices[k++] = b;
      indices[k++] = c;
      indices[k++] = d;
    }
  }
  for (let i = 0; i < m; i++) {
    const i2 = (i + 1) % m;
    indices[k++] = capL;
    indices[k++] = i;
    indices[k++] = i2;
    indices[k++] = capR;
    indices[k++] = (nSt - 1) * m + i2;
    indices[k++] = (nSt - 1) * m + i;
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  geometry.setIndex(new BufferAttribute(indices, 1));
  geometry.computeVertexNormals();
  return geometry;
}

