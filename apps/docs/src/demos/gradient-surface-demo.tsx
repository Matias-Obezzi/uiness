import { useRef } from 'react'
import { Button } from '@/components/ui/button'
import { GradientSurface, type GradientSurfaceHandle } from '@/components/ui/gradient-surface'

export default function GradientSurfaceDemo() {
  const surface = useRef<GradientSurfaceHandle>(null)
  const save = () => {
    const link = document.createElement('a')
    link.href = surface.current?.toDataURL() ?? ''
    link.download = 'gradient.png'
    link.click()
  }
  return (
    <GradientSurface
      ref={surface}
      className="flex h-80 w-full flex-col items-center justify-center gap-4 rounded-xl border p-6 text-center"
    >
      <div>
        <h2 className="font-bold text-3xl text-white tracking-tight drop-shadow-sm">Not plastic</h2>
        <p className="mt-2 text-sm text-white/85">The theme colors, melting under film grain.</p>
      </div>
      <Button variant="secondary" size="sm" onClick={save}>
        Save PNG
      </Button>
    </GradientSurface>
  )
}
