'use client'

import { useEffect, useMemo } from 'react'
import { DoubleSide } from 'three'
import { useLevaStore } from '@/stores/levaStore'
import { buildCanopyGeometry } from '@/lib/canopy'

export default function Canopy() {
  const canopy = useLevaStore((s) => s.canopy)

  const geometry = useMemo(() => buildCanopyGeometry(canopy), [canopy])
  useEffect(() => () => geometry.dispose(), [geometry])

  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        vertexColors
        roughness={0.85}
        metalness={0}
        side={DoubleSide}
        wireframe={canopy.wireframe}
      />
    </mesh>
  )
}
