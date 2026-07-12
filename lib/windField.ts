import { Vector3 } from 'three';
import type { WindConfig } from '@/configs/windConfig';
import type { CanopyConfig } from '@/configs/canopyConfig';
import { arcRadius, camberAt, chordAt, zShiftAt } from '@/lib/canopy';
import { curl3, noise1, noiseVec3, snoise3 } from '@/lib/curlNoise';

export const GROUND_Y = -9;

const TWO_PI = Math.PI * 2;
const curlOut = new Vector3();

export class WindField {
  private speed = 0;
  private dirX = 0;
  private dirZ = 1;
  private shear = 0;
  private gustStrength = 0;
  private gustFrequency = 0.1;
  private turbulence = 0;
  private turbulenceScale = 0.25;
  private tipSpill = 0;
  private tipVortex = 0;
  private obstacleSize = 0;
  private wakeTurbulence = 0;
  private wakeDeficit = 0;

  private R = 5;
  private halfAngle = 0.8;
  private chord = 2.6;
  private tipChord = 0.38;
  private cosP = 1;
  private sinP = 0;
  private btUpRatio = 0.18;
  private btDownRatio = 0.12;
  private camberM = 0.05;
  private cl = 0;
  private cTip = 1;
  private tipRX = 0;
  private tipRY = 0;
  private tipRZ = 0;
  private coreR = 0.8;
  private flowSign = 1;

  private gustT = NaN;
  private gust = 1;

  // Station scratch, filled by stationAt() for the last queried point.
  private stCL = 0; // local chord
  private stBc = 0; // ellipse semi-axis along chord
  private stBtUp = 0; // semi-thickness above the camber line
  private stBtDown = 0; // semi-thickness below (flat bottom → thinner)
  private stTx = 0;
  private stTy = 0;
  private stChX = 0;
  private stChY = 0;
  private stChZ = 0;
  private stNX = 0;
  private stNY = 0;
  private stNZ = 0;
  private stOx = 0;
  private stOy = 0;
  private stOz = 0;
  private stRelT = 0;
  private stXi = 0;
  private stEta = 0;
  private stFade = 0;
  private stOvershoot = 0;
  private stU = 0;

  setParams(wind: WindConfig, canopy: CanopyConfig): void {
    this.speed = wind.speed;
    const th = (wind.direction * Math.PI) / 180;
    this.dirX = Math.sin(th);
    this.dirZ = Math.cos(th);
    this.flowSign = this.dirZ >= 0 ? 1 : -1;
    this.shear = wind.shear;
    this.gustStrength = wind.gustStrength;
    this.gustFrequency = wind.gustFrequency;
    this.turbulence = wind.turbulence;
    this.turbulenceScale = wind.turbulenceScale;
    this.tipSpill = wind.tipSpill;
    this.tipVortex = wind.tipVortex;
    this.obstacleSize = wind.obstacleSize;
    this.wakeTurbulence = wind.wakeTurbulence;
    this.wakeDeficit = wind.wakeDeficit;

    this.R = arcRadius(canopy.span, canopy.arcAngle);
    this.halfAngle = (canopy.arcAngle * Math.PI) / 360;
    this.chord = canopy.chord;
    this.tipChord = canopy.tipChord;
    const pitchRad = (canopy.pitch * Math.PI) / 180;
    this.cosP = Math.cos(pitchRad);
    this.sinP = Math.sin(pitchRad);
    this.btUpRatio = 0.78 * canopy.thickness + 0.05;
    this.btDownRatio = 0.5 * canopy.thickness + 0.03;
    this.camberM = canopy.camber;

    // Thin-airfoil lift: Cl = 2π·sin(α + α0), α0 from camber, clamped at stall.
    const alpha = pitchRad + 1.75 * canopy.camber;
    const clRaw = TWO_PI * Math.sin(alpha);
    this.cl = wind.lift * Math.min(Math.max(clRaw, -1.5), 1.5);

    this.cTip = canopy.chord * canopy.tipChord;
    this.tipRX = this.R * Math.sin(this.halfAngle);
    this.tipRY = this.R * (Math.cos(this.halfAngle) - 1);
    this.tipRZ = zShiftAt(canopy.chord, canopy.tipChord, 1) + 0.5 * this.cTip;
    this.coreR = Math.max(0.05, wind.vortexCore * canopy.chord);
    this.gustT = NaN;
  }

  private stationAt(x: number, y: number, z: number): void {
    const phiRaw = Math.atan2(x, y + this.R);
    const phi = Math.min(Math.max(phiRaw, -this.halfAngle), this.halfAngle);
    const u = phi / this.halfAngle;
    const tx = Math.cos(phi);
    const ty = -Math.sin(phi);
    const upX = Math.sin(phi);
    const upY = Math.cos(phi);

    const cL = chordAt(this.chord, this.tipChord, u);
    const bc = 0.55 * cL * this.obstacleSize;
    const btUp = Math.max(cL * this.btUpRatio, 0.1) * this.obstacleSize;
    const btDown = Math.max(cL * this.btDownRatio, 0.07) * this.obstacleSize;

    const chX = upX * this.sinP;
    const chY = upY * this.sinP;
    const chZ = this.cosP;
    const nX = upX * this.cosP;
    const nY = upY * this.cosP;
    const nZ = -this.sinP;

    // Obstacle centre sits at mid-chord (stations are anchored at quarter-chord).
    const off = 0.25 * cL;
    const ox = this.R * Math.sin(phi) + chX * off;
    const oy = this.R * (Math.cos(phi) - 1) + chY * off;
    const oz = zShiftAt(this.chord, this.tipChord, u) + chZ * off;

    const relX = x - ox;
    const relY = y - oy;
    const relZ = z - oz;
    this.stRelT = relX * tx + relY * ty;
    this.stXi = relX * chX + relY * chY + relZ * chZ;
    // Thickness is measured from the camber line, so the obstacle arches with
    // the profile: bulged on top, near-flat underneath.
    const xNorm = Math.min(Math.max(0.5 + this.stXi / cL, 0), 1);
    this.stEta =
      relX * nX + relY * nY + relZ * nZ - camberAt(this.camberM, xNorm) * cL;

    const overshoot = Math.max(0, Math.abs(phiRaw) - this.halfAngle) * this.R;
    const fadeR = Math.max(bc, 0.4);
    this.stFade = Math.exp(-(overshoot * overshoot) / (fadeR * fadeR));
    this.stOvershoot = overshoot;

    this.stCL = cL;
    this.stBc = bc;
    this.stBtUp = btUp;
    this.stBtDown = btDown;
    this.stTx = tx;
    this.stTy = ty;
    this.stChX = chX;
    this.stChY = chY;
    this.stChZ = chZ;
    this.stNX = nX;
    this.stNY = nY;
    this.stNZ = nZ;
    this.stOx = ox;
    this.stOy = oy;
    this.stOz = oz;
    this.stU = u;
  }

  sample(out: Vector3, x: number, y: number, z: number, t: number): void {
    if (t !== this.gustT) {
      const f = this.gustFrequency;
      this.gust =
        1 +
        this.gustStrength *
          (0.6 * noise1(t * f) + 0.4 * noise1(2.7 * t * f + 13.7));
      this.gustT = t;
    }

    const hFrac = Math.min(Math.max((y - GROUND_Y) / -GROUND_Y, 0.05), 3);
    const U = this.speed * Math.pow(hFrac, this.shear) * this.gust;
    // Speed relative to the 8 m/s reference; Reynolds-style effects hang off this.
    const spdN = this.speed * 0.125;

    let vx = this.dirX * U;
    let vy = 0;
    let vz = this.dirZ * U;

    this.stationAt(x, y, z);
    const bc = this.stBc;
    const fade = this.stFade;
    const xi = this.stXi;
    const eta = this.stEta;
    const bt = eta >= 0 ? this.stBtUp : this.stBtDown;
    const btMid = 0.5 * (this.stBtUp + this.stBtDown);

    const k = bc / bt;
    const xiS = xi;
    const etaS = eta * k;
    const rsSq = xiS * xiS + etaS * etaS;
    const rs = Math.sqrt(rsSq);
    const rho = bc > 1e-4 ? rs / bc : 1e9;

    let wakeMask = 0;
    let wakeDecay = 0;

    if (bc > 1e-4 && fade > 1e-3) {
      const uXi = vx * this.stChX + vy * this.stChY + vz * this.stChZ;
      const uEta = vx * this.stNX + vy * this.stNY + vz * this.stNZ;
      const uEtaS = uEta * k;
      const Us = Math.sqrt(uXi * uXi + uEtaS * uEtaS);

      if (Us > 1e-5 && rs > 1e-5) {
        const f1x = uXi / Us;
        const f1y = uEtaS / Us;
        const f2x = -f1y;
        const f2y = f1x;
        const xiF = xiS * f1x + etaS * f1y;
        const etaF = xiS * f2x + etaS * f2y;

        // Doublet (cylinder flow) in the ellipse-to-circle scaled plane.
        const rsE = Math.max(rs, 0.95 * bc);
        const r4 = rsE * rsE * rsE * rsE;
        const kd = ((bc * bc * Us) / r4) * fade;
        const p1 = kd * (etaF * etaF - xiF * xiF);
        const p2 = -2 * kd * xiF * etaF;
        const pXiS = p1 * f1x + p2 * f2x;
        const pEtaS = p1 * f1y + p2 * f2y;
        const pXi = pXiS;
        const pEta = pEtaS / k;
        vx += this.stChX * pXi + this.stNX * pEta;
        vy += this.stChY * pXi + this.stNY * pEta;
        vz += this.stChZ * pXi + this.stNZ * pEta;

        // Bound vortex (Kutta–Joukowski): Γ = ½·Cl·U·c. Falls off with the
        // real-plane distance (not the ellipse-scaled one) so the speed-up
        // above and slow-down below keep full 1/r strength.
        const upMag = Math.sqrt(uXi * uXi + uEta * uEta);
        const gamma = this.flowSign * 0.5 * this.cl * upMag * this.stCL;
        const rTrue = Math.sqrt(xi * xi + eta * eta);
        const vTheta =
          (gamma / (TWO_PI * Math.max(rTrue, 0.45 * bc))) *
          (1 - Math.exp(-(rho * rho) / 0.3)) *
          fade;
        const cXi = (vTheta * etaS) / rs;
        const cEta = (-vTheta * xiS) / rs / k;
        vx += this.stChX * cXi + this.stNX * cEta;
        vy += this.stChY * cXi + this.stNY * cEta;
        vz += this.stChZ * cXi + this.stNZ * cEta;

        // Spanwise spill: the pressure gradient drives air outboard along the
        // underside and inboard on top, curling up around the unfenced tips.
        const wSpan = Math.exp(-((rho - 1) * (rho - 1)) / 0.45);
        if (wSpan > 1e-3) {
          const taper = 0.25 + 0.75 * this.stU * this.stU;
          const dirF = -Math.tanh(eta / (0.7 * btMid));
          const outboard = this.stU >= 0 ? 1 : -1;
          const mSpan =
            0.35 * this.tipSpill * this.cl * upMag * wSpan * taper * dirF * outboard * fade;
          vx += this.stTx * mSpan;
          vy += this.stTy * mSpan;
        }

        // Wake behind the trailing edge, in the flow frame.
        if (xiF > 0) {
          const rPerp = Math.abs(etaF) / k;
          const w = btMid * 1.5 + 0.18 * Math.max(0, xiF - bc);
          wakeMask = fade * Math.exp(-(rPerp * rPerp) / (w * w));
          // Eddies live a fixed time, so wake length scales with speed (~1 s of travel).
          wakeDecay = Math.exp(-Math.max(0, xiF - bc) / Math.max(this.speed, 1));
          const deficit = this.wakeDeficit * wakeMask * wakeDecay;
          vx *= 1 - deficit;
          vy *= 1 - deficit;
          vz *= 1 - deficit;
        }
      }
    }

    if (this.tipVortex > 0) {
      const gammaT =
        this.flowSign * this.tipVortex * 0.5 * Math.abs(this.cl) * U * this.cTip;
      // Higher Re tightens the core, so fast wind spins a smaller, sharper vortex.
      const coreR = this.coreR * Math.min(Math.max(1.6 / (0.6 + spdN), 0.45), 2.2);
      const lam = Math.max(6 * coreR, 1.5);
      for (let side = -1; side <= 1; side += 2) {
        let px = x - side * this.tipRX;
        let py = y - this.tipRY;
        let pz = z - this.tipRZ;
        const s = px * this.dirX + pz * this.dirZ;

        // Crow-style meander: waves advect downstream at U and grow with FST.
        const ph = (TWO_PI * (s - this.speed * t)) / lam;
        const g = Math.min(Math.max(s / (3 * Math.max(this.tipRX, 1)), 0), 1);
        const mAmp = coreR * (0.35 + 4 * this.turbulence) * g * g * (3 - 2 * g);
        const lat = mAmp * Math.sin(0.53 * ph + 4.2 + side);
        py += mAmp * Math.sin(ph + side * 1.7);
        px -= this.dirZ * lat;
        pz += this.dirX * lat;

        const hx = px - s * this.dirX;
        const hy = py;
        const hz = pz - s * this.dirZ;
        const h = Math.sqrt(hx * hx + hy * hy + hz * hz);
        if (h > 1e-4) {
          // Age in seconds since shed: the core diffuses and the swirl decays,
          // faster in turbulent air.
          const ageT = Math.max(0, s) / Math.max(this.speed, 0.5);
          const cr = coreR * (1 + 0.3 * ageT);
          const decay = Math.exp(-ageT * (0.05 + 0.8 * this.turbulence + 0.04 * spdN));
          const semiInf = 1 + s / Math.sqrt(s * s + h * h);
          const core = 1 - Math.exp(-(h * h) / (cr * cr));
          const vm = ((side * gammaT) / (4 * Math.PI * h) / h) * semiInf * core * decay;
          vx += vm * (-this.dirZ * hy);
          vy += vm * (this.dirZ * hx - this.dirX * hz);
          vz += vm * (this.dirX * hy);
        }
      }
    }

    if (this.turbulence > 0 || wakeMask > 0.01) {
      const s = this.turbulenceScale * (0.85 + 0.15 * spdN);
      const adv = t * this.speed * 0.4 * s;
      // Eddies churn in place on top of being advected; small ones evolve faster.
      const churn = t * (0.12 + 0.5 * spdN);
      const qx = x * s - this.dirX * adv;
      const qy = y * s + 0.3 * churn;
      const qz = z * s - this.dirZ * adv;

      // Intermittency: a slow large-scale cell makes gusty patches and calm spots.
      const gustCell = snoise3(qx * 0.22, qy * 0.22 + 0.05 * t, qz * 0.22);
      const patchy = 1 + 0.75 * gustCell;

      curl3(curlOut, qx, qy, qz, 0.35);
      let tx = 0.75 * curlOut.x;
      let ty = 0.75 * curlOut.y;
      let tz = 0.75 * curlOut.z;
      curl3(curlOut, qx * 2.6 + 7.3, qy * 2.6 + churn - 11.9, qz * 2.6 + 5.1, 0.35);
      tx += 0.42 * curlOut.x;
      ty += 0.42 * curlOut.y;
      tz += 0.42 * curlOut.z;
      noiseVec3(curlOut, qx * 6.2 - 9.1, qy * 6.2 + 3 * churn + 3.7, qz * 6.2 + 17.9);
      tx += 0.25 * curlOut.x;
      ty += 0.25 * curlOut.y;
      tz += 0.25 * curlOut.z;

      // Laminar below ~1 m/s, relatively choppier as Re climbs past the reference.
      const cut = Math.min(Math.max((this.speed - 0.4) / 2.1, 0), 1);
      const reFac = cut * cut * (3 - 2 * cut) * (0.6 + 0.8 * Math.min(Math.max(0.5 * spdN, 0), 1));
      const amp =
        this.speed *
        reFac *
        (0.45 * this.turbulence + 0.5 * this.wakeTurbulence * wakeMask * wakeDecay);
      vx += tx * patchy * amp;
      // ABL anisotropy: vertical fluctuations are weaker than horizontal ones.
      vy += ty * patchy * amp * 0.72;
      vz += tz * patchy * amp;
    }

    // Impermeability: kill the surface-normal velocity component near the fabric.
    if (bc > 1e-4 && fade > 1e-3 && rho < 1.6) {
      let nx = this.stChX * (xi / (bc * bc)) + this.stNX * (eta / (bt * bt));
      let ny = this.stChY * (xi / (bc * bc)) + this.stNY * (eta / (bt * bt));
      let nz = this.stChZ * (xi / (bc * bc)) + this.stNZ * (eta / (bt * bt));
      const nLen = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (nLen > 1e-6) {
        nx /= nLen;
        ny /= nLen;
        nz /= nLen;
        const w = fade * Math.min(Math.max((1.6 - rho) / 0.6, 0), 1);
        const vn = vx * nx + vy * ny + vz * nz;
        vx -= nx * vn * w;
        vy -= ny * vn * w;
        vz -= nz * vn * w;
        if (rho < 1) {
          const push = (1 - rho) * (2 + 0.25 * this.speed) * fade;
          vx += nx * push;
          vy += ny * push;
          vz += nz * push;
        }
      }
    }

    out.set(vx, vy, vz);
  }

  // Projects a point that ended up inside the canopy back onto its surface.
  constrain(p: Vector3): void {
    this.stationAt(p.x, p.y, p.z);
    const bc = this.stBc;
    if (bc < 1e-4 || this.stOvershoot > 0.25 * this.cTip) return;

    const k = bc / (this.stEta >= 0 ? this.stBtUp : this.stBtDown);
    const xiS = this.stXi;
    const etaS = this.stEta * k;
    const rs = Math.sqrt(xiS * xiS + etaS * etaS);
    const rho = rs / bc;
    if (rho >= 1.04 || rho < 1e-6) return;

    const f = 1.04 / rho;
    const xi = this.stXi * f;
    const eta = this.stEta * f;
    const xNorm = Math.min(Math.max(0.5 + xi / this.stCL, 0), 1);
    const etaN = eta + camberAt(this.camberM, xNorm) * this.stCL;
    p.set(
      this.stOx + this.stTx * this.stRelT + this.stChX * xi + this.stNX * etaN,
      this.stOy + this.stTy * this.stRelT + this.stChY * xi + this.stNY * etaN,
      this.stOz + this.stChZ * xi + this.stNZ * etaN
    );
  }
}
