import Scene from '@/components/Scene'
import LevaControls from '@/components/LevaControls'
import WindControlMenu from '@/components/glassUI/WindControlMenu'

export default function Home() {
  return (
    <main className="w-full h-dvh">
      <LevaControls />
      <Scene />
      <WindControlMenu />
    </main>
  )
}
