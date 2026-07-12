'use client'

import { useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import { EffectComposer, SelectiveBloom } from '@react-three/postprocessing'
import type { Light, Object3D } from 'three'
import { useLevaStore } from '@/stores/levaStore'
import { useSceneRefs } from '@/stores/sceneRefsStore'

export default function Effects() {
  const scene = useLevaStore((s) => s.scene)
  const particles = useSceneRefs((s) => s.particles)
  const scene3 = useThree((s) => s.scene)

  // SelectiveBloom wants the scene lights on its selection layer.
  const lights = useMemo(() => {
    const out: Object3D[] = []
    scene3.traverse((o) => {
      if ((o as Light).isLight) out.push(o)
    })
    return out
  }, [scene3])

  if (!scene.bloom || !particles) return null

  return (
    <EffectComposer>
      <SelectiveBloom
        selection={particles}
        lights={lights}
        ignoreBackground
        mipmapBlur
        intensity={scene.bloomIntensity}
        luminanceThreshold={scene.bloomThreshold}
        luminanceSmoothing={0.05}
        radius={scene.bloomRadius}
      />
    </EffectComposer>
  )
}
