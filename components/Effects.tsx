'use client'

import { Bloom, EffectComposer } from '@react-three/postprocessing'
import { useLevaStore } from '@/stores/levaStore'

export default function Effects() {
  const scene = useLevaStore((s) => s.scene)

  if (!scene.bloom) return null

  return (
    <EffectComposer>
      <Bloom
        mipmapBlur
        intensity={scene.bloomIntensity}
        luminanceThreshold={scene.bloomThreshold}
        radius={scene.bloomRadius}
      />
    </EffectComposer>
  )
}
