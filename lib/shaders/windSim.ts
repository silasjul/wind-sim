import { GROUND_Y } from '@/lib/windField';

// GLSL port of lib/windField.ts — keep the two in sync.
const FIELD_GLSL = /* glsl */ `
const float PI = 3.14159265359;
const float TWO_PI = 6.28318530718;
const float GROUND_Y = ${GROUND_Y.toFixed(1)};

uniform float uSpeed;
uniform vec2 uDir;
uniform float uFlowSign;
uniform float uShear;
uniform float uGust;
uniform float uTurbulence;
uniform float uTurbScale;
uniform float uTipSpill;
uniform float uTipVortex;
uniform float uCl;
uniform float uCTip;
uniform vec3 uTipR;
uniform vec2 uTipWobble;
uniform float uCoreR;
uniform float uWakeTurbulence;
uniform float uWakeDeficit;
uniform float uR;
uniform float uHalfAngle;
uniform float uChord;
uniform float uTipChord;
uniform float uCosP;
uniform float uSinP;
uniform float uBtRatio;
uniform float uObstacleSize;

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 10.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);

  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);

  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;

  i = mod289(i);
  vec4 p = permute(permute(permute(
      i.z + vec4(0.0, i1.z, i2.z, 1.0))
      + i.y + vec4(0.0, i1.y, i2.y, 1.0))
      + i.x + vec4(0.0, i1.x, i2.x, 1.0));

  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;

  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);

  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);

  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);

  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);

  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));

  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;

  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);

  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;

  vec4 m = max(0.5 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 105.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

float psiX(vec3 p) { return snoise(p); }
float psiY(vec3 p) { return snoise(p + vec3(31.7, 31.7, -31.7)); }
float psiZ(vec3 p) { return snoise(p + vec3(-43.3, 43.3, -43.3)); }

vec3 curl3(vec3 p, float eps) {
  float inv2e = 0.5 / eps;
  vec3 ex = vec3(eps, 0.0, 0.0);
  vec3 ey = vec3(0.0, eps, 0.0);
  vec3 ez = vec3(0.0, 0.0, eps);
  float dZdy = (psiZ(p + ey) - psiZ(p - ey)) * inv2e;
  float dYdz = (psiY(p + ez) - psiY(p - ez)) * inv2e;
  float dXdz = (psiX(p + ez) - psiX(p - ez)) * inv2e;
  float dZdx = (psiZ(p + ex) - psiZ(p - ex)) * inv2e;
  float dYdx = (psiY(p + ex) - psiY(p - ex)) * inv2e;
  float dXdy = (psiX(p + ey) - psiX(p - ey)) * inv2e;
  return vec3(dZdy - dYdz, dXdz - dZdx, dYdx - dXdy);
}

float chordAt(float u) {
  float e = sqrt(max(0.0, 1.0 - u * u));
  return uChord * (uTipChord + (1.0 - uTipChord) * e);
}

float zShiftAt(float u) {
  return 0.4 * (uChord - chordAt(u));
}

struct Station {
  float cL;
  float bc;
  float bt;
  vec2 tan2;
  vec3 ch;
  vec3 n;
  vec3 o;
  float relT;
  float xi;
  float eta;
  float fade;
  float overshoot;
  float u;
};

Station stationAt(vec3 p) {
  float phiRaw = atan(p.x, p.y + uR);
  float phi = clamp(phiRaw, -uHalfAngle, uHalfAngle);
  float u = phi / uHalfAngle;
  float tx = cos(phi);
  float ty = -sin(phi);
  float upX = sin(phi);
  float upY = cos(phi);

  float cL = chordAt(u);
  float bc = 0.55 * cL * uObstacleSize;
  float bt = max(cL * uBtRatio, 0.1) * uObstacleSize;

  vec3 ch = vec3(upX * uSinP, upY * uSinP, uCosP);
  vec3 n = vec3(upX * uCosP, upY * uCosP, -uSinP);

  float off = 0.25 * cL;
  vec3 o = vec3(uR * sin(phi), uR * (cos(phi) - 1.0), zShiftAt(u)) + ch * off;

  vec3 rel = p - o;
  float relT = rel.x * tx + rel.y * ty;
  float xi = dot(rel, ch);
  float eta = dot(rel, n);

  float overshoot = max(0.0, abs(phiRaw) - uHalfAngle) * uR;
  float fadeR = max(bc, 0.4);
  float fade = exp(-(overshoot * overshoot) / (fadeR * fadeR));

  return Station(cL, bc, bt, vec2(tx, ty), ch, n, o, relT, xi, eta, fade, overshoot, u);
}

vec3 sampleWind(vec3 p, float t) {
  float hFrac = clamp((p.y - GROUND_Y) / -GROUND_Y, 0.05, 3.0);
  float U = uSpeed * pow(hFrac, uShear) * uGust;

  vec3 v = vec3(uDir.x * U, 0.0, uDir.y * U);

  Station st = stationAt(p);
  float bc = st.bc;
  float bt = st.bt;
  float fade = st.fade;
  float xi = st.xi;
  float eta = st.eta;

  float k = bc / max(bt, 1e-5);
  float xiS = xi;
  float etaS = eta * k;
  float rsSq = xiS * xiS + etaS * etaS;
  float rs = sqrt(rsSq);
  float rho = bc > 1e-4 ? rs / bc : 1e9;

  float wakeMask = 0.0;
  float wakeDecay = 0.0;

  if (bc > 1e-4 && fade > 1e-3) {
    float uXi = dot(v, st.ch);
    float uEta = dot(v, st.n);
    float uEtaS = uEta * k;
    float Us = sqrt(uXi * uXi + uEtaS * uEtaS);

    if (Us > 1e-5 && rs > 1e-5) {
      vec2 f1 = vec2(uXi, uEtaS) / Us;
      vec2 f2 = vec2(-f1.y, f1.x);
      float xiF = xiS * f1.x + etaS * f1.y;
      float etaF = xiS * f2.x + etaS * f2.y;

      float rsE = max(rs, 0.95 * bc);
      float r4 = rsE * rsE * rsE * rsE;
      float kd = ((bc * bc * Us) / r4) * fade;
      float p1 = kd * (etaF * etaF - xiF * xiF);
      float p2 = -2.0 * kd * xiF * etaF;
      float pXi = p1 * f1.x + p2 * f2.x;
      float pEta = (p1 * f1.y + p2 * f2.y) / k;
      v += st.ch * pXi + st.n * pEta;

      float upMag = sqrt(uXi * uXi + uEta * uEta);
      float gamma = uFlowSign * 0.5 * uCl * upMag * st.cL;
      float vTheta = (gamma / (TWO_PI * max(rs, 0.3 * bc))) * (1.0 - exp(-rsSq / (bc * bc))) * fade;
      float cXi = (vTheta * etaS) / rs;
      float cEta = (-vTheta * xiS) / rs / k;
      v += st.ch * cXi + st.n * cEta;

      float wSpan = exp(-((rho - 1.0) * (rho - 1.0)) / 0.45);
      if (wSpan > 1e-3) {
        float taper = 0.25 + 0.75 * st.u * st.u;
        float dirF = -tanh(eta / (0.7 * bt));
        float outboard = st.u >= 0.0 ? 1.0 : -1.0;
        float mSpan = 0.35 * uTipSpill * uCl * upMag * wSpan * taper * dirF * outboard * fade;
        v.x += st.tan2.x * mSpan;
        v.y += st.tan2.y * mSpan;
      }

      if (xiF > 0.0) {
        float rPerp = abs(etaF) / k;
        float w = bt * 1.5 + 0.18 * max(0.0, xiF - bc);
        wakeMask = fade * exp(-(rPerp * rPerp) / (w * w));
        wakeDecay = exp(-max(0.0, xiF - bc) / 8.0);
        float deficit = uWakeDeficit * wakeMask * wakeDecay;
        v *= 1.0 - deficit;
      }
    }
  }

  if (uTipVortex > 0.0) {
    float gammaT = uFlowSign * uTipVortex * 0.5 * abs(uCl) * U * uCTip;
    for (int i = 0; i < 2; i++) {
      float side = i == 0 ? -1.0 : 1.0;
      vec3 pp = p - vec3(side * (uTipR.x + uTipWobble.y), uTipR.y + uTipWobble.x, uTipR.z);
      float s = pp.x * uDir.x + pp.z * uDir.y;
      vec3 h3 = vec3(pp.x - s * uDir.x, pp.y, pp.z - s * uDir.y);
      float h = length(h3);
      if (h > 1e-4) {
        float semiInf = 1.0 + s / sqrt(s * s + h * h);
        float core = 1.0 - exp(-(h * h) / (uCoreR * uCoreR));
        float vm = ((side * gammaT) / (4.0 * PI * h) / h) * semiInf * core;
        v += vm * vec3(-uDir.y * h3.y, uDir.y * h3.x - uDir.x * h3.z, uDir.x * h3.y);
      }
    }
  }

  if (uTurbulence > 0.0 || wakeMask > 0.01) {
    float s = uTurbScale;
    float adv = t * uSpeed * 0.4 * s;
    vec3 q = vec3(p.x * s - uDir.x * adv, p.y * s + t * 0.05, p.z * s - uDir.y * adv);
    vec3 c1 = curl3(q, 0.35);
    vec3 c2 = curl3(q * 2.6 + vec3(7.3, -11.9, 5.1), 0.35);
    float amp = uSpeed * (0.45 * uTurbulence + 0.5 * uWakeTurbulence * wakeMask * wakeDecay);
    v += (0.8 * c1 + 0.45 * c2) * amp;
  }

  if (bc > 1e-4 && fade > 1e-3 && rho < 1.6) {
    vec3 nrm = st.ch * (xi / (bc * bc)) + st.n * (eta / (bt * bt));
    float nLen = length(nrm);
    if (nLen > 1e-6) {
      nrm /= nLen;
      float w = fade * clamp((1.6 - rho) / 0.6, 0.0, 1.0);
      float vn = dot(v, nrm);
      v -= nrm * vn * w;
      if (rho < 1.0) {
        v += nrm * ((1.0 - rho) * (2.0 + 0.25 * uSpeed) * fade);
      }
    }
  }

  return v;
}

vec3 constrainToCanopy(vec3 p) {
  Station st = stationAt(p);
  if (st.bc < 1e-4 || st.overshoot > 0.25 * uCTip) return p;

  float k = st.bc / max(st.bt, 1e-5);
  float xiS = st.xi;
  float etaS = st.eta * k;
  float rs = sqrt(xiS * xiS + etaS * etaS);
  float rho = rs / st.bc;
  if (rho >= 1.04 || rho < 1e-6) return p;

  float f = 1.04 / rho;
  float xi = st.xi * f;
  float eta = st.eta * f;
  return vec3(
    st.o.x + st.tan2.x * st.relT + st.ch.x * xi + st.n.x * eta,
    st.o.y + st.tan2.y * st.relT + st.ch.y * xi + st.n.y * eta,
    st.o.z + st.ch.z * xi + st.n.z * eta
  );
}
`;

// Each particle owns a column of uTrail texels: row 0 is the head (integrated
// through the field), rows below shift down one node per frame. Every row reads
// the head texel so a whole trail respawns in the same frame.
export const SIM_FRAGMENT = /* glsl */ `
${FIELD_GLSL}

uniform float uDt;
uniform float uTime;
uniform float uSeed;
uniform float uSpeedScale;
uniform float uTrail;
uniform float uSpan;
uniform float uHalfW;
uniform float uHalfH;
uniform float uCy;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec2 texel = 1.0 / resolution.xy;
  vec2 uv = gl_FragCoord.xy * texel;
  float rowIndex = floor(gl_FragCoord.y);
  float j = mod(rowIndex, uTrail);
  vec2 headUv = vec2(uv.x, (rowIndex - j + 0.5) * texel.y);
  vec4 head = texture2D(texturePosition, headUv);

  float s = head.x * uDir.x + head.z * uDir.y;
  float l = -head.x * uDir.y + head.z * uDir.x;
  bool dead = head.w <= 0.0
    || s > uSpan * 1.35
    || s < -uSpan * 1.1
    || abs(l) > uHalfW * 1.15
    || abs(head.y - uCy) > uHalfH * 1.25;

  if (dead) {
    vec2 pid = headUv;
    float r1 = hash12(pid + uSeed);
    float r2 = hash12(pid + uSeed + 19.19);
    float r3 = hash12(pid + uSeed + 47.47);
    float r4 = hash12(pid + uSeed + 3.7);
    float r5 = hash12(pid + uSeed + 91.91);
    float rs = -uSpan * 0.7 - r1 * uSpan * 0.3;
    bool core = r2 < 0.75;
    float rl = (r3 * 2.0 - 1.0) * (core ? uHalfW * 0.75 : uHalfW);
    float ry = uCy + (r4 * 2.0 - 1.0) * (core ? uHalfH * 0.6 : uHalfH);
    vec3 sp = vec3(uDir.x * rs - uDir.y * rl, ry, uDir.y * rs + uDir.x * rl);
    gl_FragColor = vec4(sp, j < 0.5 ? 3.0 + 5.0 * r5 : 0.0);
  } else if (j < 0.5) {
    vec3 pos = head.xyz;
    vec3 v = sampleWind(pos, uTime);
    pos += v * (uDt * uSpeedScale);
    pos = constrainToCanopy(pos);
    gl_FragColor = vec4(pos, head.w - uDt);
  } else {
    gl_FragColor = vec4(texture2D(texturePosition, vec2(uv.x, uv.y - texel.y)).xyz, 0.0);
  }
}
`;

export const TRAIL_VERTEX = /* glsl */ `
uniform sampler2D uPosTex;
uniform float uTexelY;
uniform float uTrail;
uniform float uInvStep;
uniform float uMaxColorSpeed;
uniform float uFadePower;
uniform float uBrightness;
uniform float uFocusDist;
uniform float uFocusRange;
uniform float uFocusStrength;
uniform vec3 uColorSlow;
uniform vec3 uColorMid;
uniform vec3 uColorFast;
varying vec3 vColor;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void main() {
  vec2 uv = position.xy;
  float j = position.z;
  vec3 cur = texture2D(uPosTex, uv).xyz;
  float towardHead = j < 0.5 ? 1.0 : -1.0;
  vec3 nb = texture2D(uPosTex, vec2(uv.x, uv.y + towardHead * uTexelY)).xyz;
  float speed = length(nb - cur) * uInvStep;
  float t = min(speed / uMaxColorSpeed, 1.0);
  vec3 c = t < 0.5
    ? mix(uColorSlow, uColorMid, t * 2.0)
    : mix(uColorMid, uColorFast, t * 2.0 - 1.0);

  vec4 mvPosition = modelViewMatrix * vec4(cur, 1.0);
  float dz = (-mvPosition.z - uFocusDist) / uFocusRange;
  float focus = mix(1.0, exp(-dz * dz), uFocusStrength);
  float grain = 0.55 + 0.45 * hash12(vec2(uv.x, uv.y - j * uTexelY) * 913.7);

  float fade = pow(1.0 - j / uTrail, uFadePower) * uBrightness * focus * grain;
  vColor = c * fade;
  gl_Position = projectionMatrix * mvPosition;
}
`;

export const TRAIL_FRAGMENT = /* glsl */ `
varying vec3 vColor;

void main() {
  gl_FragColor = vec4(vColor, 1.0);
}
`;
