'use client'

import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import Canopy from '@/components/Canopy'
import WindParticles from '@/components/WindParticles'
import Effects from '@/components/Effects'
import EnvironmentHDR from '@/components/EnvironmentHDR'

export default function Scene() {
  return (
    <Canvas camera={{ position: [-9, 0.5, 0], fov: 45 }}>
      <color attach="background" args={['#000000']} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[5, 8, 4]} intensity={1.3} />
      <directionalLight position={[-6, -4, -6]} intensity={0.25} color="#4060ff" />
      <Suspense fallback={null}>
        <EnvironmentHDR />
      </Suspense>
      <Canopy />
      <WindParticles />
      <Effects />
      <OrbitControls makeDefault enableDamping target={[0, -1.5, 0]} />
    </Canvas>
  )
}
