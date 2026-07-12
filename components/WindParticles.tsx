'use client'

import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  ShaderMaterial,
  Vector2,
  Vector3,
  type IUniform,
  type LineSegments,
} from 'three'
import {
  GPUComputationRenderer,
  type Variable,
} from 'three/examples/jsm/misc/GPUComputationRenderer.js'
import { useLevaStore } from '@/stores/levaStore'
import { useSceneRefs } from '@/stores/sceneRefsStore'
import { arcRadius, zShiftAt } from '@/lib/canopy'
import { noise1 } from '@/lib/curlNoise'
import { SIM_FRAGMENT, TRAIL_FRAGMENT, TRAIL_VERTEX } from '@/lib/shaders/windSim'
import type { WindConfig } from '@/configs/windConfig'
import type { CanopyConfig } from '@/configs/canopyConfig'
import type { ParticlesConfig } from '@/configs/particlesConfig'

const TEX_W = 512
const TWO_PI = Math.PI * 2

type Uniforms = Record<string, IUniform>

function canopyMidY(span: number, arcAngle: number): number {
  const halfAngle = (arcAngle * Math.PI) / 360
  return 0.5 * arcRadius(span, arcAngle) * (Math.cos(halfAngle) - 1)
}

function makeSimUniforms(trail: number): Uniforms {
  return {
    uDt: { value: 0 },
    uTime: { value: 0 },
    uSeed: { value: 0 },
    uSpeedScale: { value: 1 },
    uPrevInvStep: { value: 1 },
    uTrail: { value: trail },
    uSpan: { value: 1 },
    uHalfW: { value: 1 },
    uHalfH: { value: 1 },
    uCy: { value: 0 },
    uSpeed: { value: 0 },
    uDir: { value: new Vector2(0, 1) },
    uFlowSign: { value: 1 },
    uShear: { value: 0 },
    uGust: { value: 1 },
    uTurbulence: { value: 0 },
    uTurbScale: { value: 0.25 },
    uTipSpill: { value: 0 },
    uTipVortex: { value: 0 },
    uCl: { value: 0 },
    uCTip: { value: 1 },
    uTipR: { value: new Vector3() },
    uTipWobble: { value: new Vector2() },
    uCoreR: { value: 0.8 },
    uWakeTurbulence: { value: 0 },
    uWakeDeficit: { value: 0 },
    uR: { value: 5 },
    uHalfAngle: { value: 0.8 },
    uChord: { value: 2.6 },
    uTipChord: { value: 0.38 },
    uCosP: { value: 1 },
    uSinP: { value: 0 },
    uBtUpRatio: { value: 0.18 },
    uBtDownRatio: { value: 0.12 },
    uCamber: { value: 0.05 },
    uObstacleSize: { value: 1 },
  }
}

// Mirrors WindField.setParams in lib/windField.ts.
function setFieldUniforms(u: Uniforms, wind: WindConfig, canopy: CanopyConfig): void {
  const R = arcRadius(canopy.span, canopy.arcAngle)
  const halfAngle = (canopy.arcAngle * Math.PI) / 360
  const pitchRad = (canopy.pitch * Math.PI) / 180
  const alpha = pitchRad + 1.75 * canopy.camber
  const clRaw = TWO_PI * Math.sin(alpha)
  const cTip = canopy.chord * canopy.tipChord

  u.uSpeed.value = wind.speed
  u.uShear.value = wind.shear
  u.uTurbulence.value = wind.turbulence
  u.uTurbScale.value = wind.turbulenceScale
  u.uTipSpill.value = wind.tipSpill
  u.uTipVortex.value = wind.tipVortex
  u.uWakeTurbulence.value = wind.wakeTurbulence
  u.uWakeDeficit.value = wind.wakeDeficit
  u.uObstacleSize.value = wind.obstacleSize
  u.uCl.value = wind.lift * Math.min(Math.max(clRaw, -1.5), 1.5)
  u.uCTip.value = cTip
  ;(u.uTipR.value as Vector3).set(
    R * Math.sin(halfAngle),
    R * (Math.cos(halfAngle) - 1),
    zShiftAt(canopy.chord, canopy.tipChord, 1) + 0.5 * cTip
  )
  u.uCoreR.value = Math.max(0.05, wind.vortexCore * canopy.chord)
  u.uR.value = R
  u.uHalfAngle.value = halfAngle
  u.uChord.value = canopy.chord
  u.uTipChord.value = canopy.tipChord
  u.uCosP.value = Math.cos(pitchRad)
  u.uSinP.value = Math.sin(pitchRad)
  u.uBtUpRatio.value = 0.78 * canopy.thickness + 0.05
  u.uBtDownRatio.value = 0.5 * canopy.thickness + 0.03
  u.uCamber.value = canopy.camber
  u.uSpan.value = canopy.span
  u.uCy.value = canopyMidY(canopy.span, canopy.arcAngle)
}

export default function WindParticles() {
  const { count, trailLength } = useLevaStore((s) => s.particles)
  const gl = useThree((s) => s.gl)

  const gpuRef = useRef<GPUComputationRenderer | null>(null)
  const posVarRef = useRef<Variable | null>(null)
  const simUniformsRef = useRef<Uniforms | null>(null)
  const matRef = useRef<ShaderMaterial | null>(null)
  const lastWind = useRef<WindConfig | null>(null)
  const lastCanopy = useRef<CanopyConfig | null>(null)
  const lastParticles = useRef<ParticlesConfig | null>(null)
  const time = useRef(0)
  const prevInvStep = useRef(1)
  const lineRef = useRef<LineSegments>(null)

  useEffect(() => {
    const { canopy, particles } = useLevaStore.getState()
    const trail = trailLength
    const blocks = Math.max(1, Math.round(count / TEX_W))
    const n = blocks * TEX_W
    const texH = blocks * trail

    const gpu = new GPUComputationRenderer(TEX_W, texH, gl)
    const tex0 = gpu.createTexture()
    const data = tex0.image.data as Float32Array
    const span = canopy.span
    const cy = canopyMidY(span, canopy.arcAngle)
    for (let p = 0; p < n; p++) {
      const col = p % TEX_W
      const block = (p / TEX_W) | 0
      const x = (Math.random() * 2 - 1) * span * particles.marginH
      const y = cy + (Math.random() * 2 - 1) * span * particles.marginV
      const z = (Math.random() * 2 - 1) * span * 0.9
      const life = Math.random() * 3
      for (let j = 0; j < trail; j++) {
        const o = ((block * trail + j) * TEX_W + col) * 4
        data[o] = x
        data[o + 1] = y
        data[o + 2] = z
        data[o + 3] = j === 0 ? life : 0
      }
    }

    const posVar = gpu.addVariable('texturePosition', SIM_FRAGMENT, tex0)
    gpu.setVariableDependencies(posVar, [posVar])
    const simUniforms = makeSimUniforms(trail)
    Object.assign(posVar.material.uniforms, simUniforms)
    const err = gpu.init()
    if (err) console.error('WindParticles GPU init failed:', err)

    const verts = new Float32Array(n * trail * 3)
    for (let p = 0; p < n; p++) {
      const col = p % TEX_W
      const block = (p / TEX_W) | 0
      const u = (col + 0.5) / TEX_W
      for (let j = 0; j < trail; j++) {
        const o = (p * trail + j) * 3
        verts[o] = u
        verts[o + 1] = (block * trail + j + 0.5) / texH
        verts[o + 2] = j
      }
    }
    const indices = new Uint32Array(n * (trail - 1) * 2)
    let k = 0
    for (let p = 0; p < n; p++) {
      for (let j = 0; j < trail - 1; j++) {
        indices[k++] = p * trail + j
        indices[k++] = p * trail + j + 1
      }
    }
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(verts, 3))
    geometry.setIndex(new BufferAttribute(indices, 1))

    const material = new ShaderMaterial({
      uniforms: {
        uPosTex: { value: null },
        uTexelX: { value: 1 / TEX_W },
        uTexelY: { value: 1 / texH },
        uTrail: { value: trail },
        uDir: { value: new Vector2(0, 1) },
        uSpan: { value: canopy.span },
        uHalfW: { value: canopy.span * particles.marginH },
        uHalfH: { value: canopy.span * particles.marginV },
        uCy: { value: cy },
        uMaxColorSpeed: { value: particles.maxColorSpeed },
        uFadePower: { value: particles.fadePower },
        uBrightness: { value: particles.brightness },
        uOcclusion: { value: particles.occlusion },
        uFocusDist: { value: 15 },
        uFocusRange: { value: particles.focusRange },
        uFocusStrength: { value: particles.focus },
        uColorSlow: { value: new Color(particles.colorSlow) },
        uColorMid: { value: new Color(particles.colorMid) },
        uColorFast: { value: new Color(particles.colorFast) },
      },
      vertexShader: TRAIL_VERTEX,
      fragmentShader: TRAIL_FRAGMENT,
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
    })

    gpuRef.current = gpu
    posVarRef.current = posVar
    simUniformsRef.current = posVar.material.uniforms
    matRef.current = material
    lastWind.current = null
    lastCanopy.current = null
    lastParticles.current = null
    if (lineRef.current) {
      lineRef.current.geometry = geometry
      lineRef.current.material = material
    }

    return () => {
      gpuRef.current = null
      posVarRef.current = null
      simUniformsRef.current = null
      matRef.current = null
      gpu.dispose()
      geometry.dispose()
      material.dispose()
    }
  }, [count, trailLength, gl])

  useFrame((state, delta) => {
    const gpu = gpuRef.current
    const posVar = posVarRef.current
    const su = simUniformsRef.current
    const mat = matRef.current
    if (!gpu || !posVar || !su || !mat) return

    const { wind, canopy, particles, scene } = useLevaStore.getState()

    if (wind !== lastWind.current || canopy !== lastCanopy.current) {
      setFieldUniforms(su, wind, canopy)
      lastWind.current = wind
      lastCanopy.current = canopy
    }

    const dt = Math.min(delta, 0.033) * scene.timeScale
    time.current += dt
    const t = time.current

    // Taylor's frozen turbulence: gusts blow past faster in stronger wind.
    const gf = wind.gustFrequency * (0.35 + 0.65 * wind.speed * 0.125)
    const veer = wind.gustStrength * 0.15 * noise1(t * gf * 0.35 + 41.3)
    const th = (wind.direction * Math.PI) / 180 + veer
    const dz = Math.cos(th)
    ;(su.uDir.value as Vector2).set(Math.sin(th), dz)
    su.uFlowSign.value = dz >= 0 ? 1 : -1
    su.uGust.value =
      1 + wind.gustStrength * (0.6 * noise1(t * gf) + 0.4 * noise1(2.7 * t * gf + 13.7))
    // Strouhal scaling: wobble frequency f = St·U/c with St ≈ 0.18.
    const fShed = (0.18 * wind.speed) / Math.max(canopy.chord, 0.1)
    ;(su.uTipWobble.value as Vector2).set(
      0.1 * canopy.chord * noise1(t * fShed + 3.1),
      0.12 * canopy.chord * noise1(t * fShed * 0.73 + 27.0)
    )
    su.uTime.value = t
    su.uDt.value = dt
    su.uSeed.value = Math.random() * 61.7
    su.uSpeedScale.value = particles.speedScale
    su.uHalfW.value = canopy.span * particles.marginH
    su.uHalfH.value = canopy.span * particles.marginV

    if (dt > 0) {
      su.uPrevInvStep.value = prevInvStep.current
      gpu.compute()
      prevInvStep.current = 1 / (dt * Math.max(particles.speedScale, 1e-4))
    }

    const mu = mat.uniforms
    mu.uPosTex.value = gpu.getCurrentRenderTarget(posVar).texture
    ;(mu.uDir.value as Vector2).copy(su.uDir.value as Vector2)
    mu.uSpan.value = su.uSpan.value
    mu.uHalfW.value = su.uHalfW.value
    mu.uHalfH.value = su.uHalfH.value
    mu.uCy.value = su.uCy.value
    const cam = state.camera.position
    const cy = su.uCy.value as number
    mu.uFocusDist.value = Math.sqrt(cam.x * cam.x + (cam.y - cy) * (cam.y - cy) + cam.z * cam.z)
    if (particles !== lastParticles.current) {
      mu.uMaxColorSpeed.value = particles.maxColorSpeed
      mu.uFadePower.value = particles.fadePower
      mu.uBrightness.value = particles.brightness
      mu.uOcclusion.value = particles.occlusion
      mu.uFocusRange.value = particles.focusRange
      mu.uFocusStrength.value = particles.focus
      ;(mu.uColorSlow.value as Color).set(particles.colorSlow)
      ;(mu.uColorMid.value as Color).set(particles.colorMid)
      ;(mu.uColorFast.value as Color).set(particles.colorFast)
      lastParticles.current = particles
    }
  })

  return (
    <lineSegments
      ref={(obj) => {
        lineRef.current = obj
        useSceneRefs.getState().setParticles(obj)
      }}
      frustumCulled={false}
    />
  )
}
