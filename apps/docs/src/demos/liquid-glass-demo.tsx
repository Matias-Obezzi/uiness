import { HeartIcon, PauseIcon, SkipBackIcon, SkipForwardIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { LiquidGlass } from '@/components/ui/liquid-glass'

export default function LiquidGlassDemo() {
  return (
    <div className="relative isolate flex h-96 w-full flex-col items-center justify-center gap-6 overflow-hidden rounded-xl border p-6">
      <img
        src="/img/gallery-3.png"
        alt=""
        className="absolute inset-0 -z-10 size-full object-cover"
      />
      <LiquidGlass className="w-full max-w-xs rounded-3xl p-5">
        <p className="text-muted-foreground text-xs uppercase tracking-wide">Now playing</p>
        <h3 className="mt-1 font-semibold text-lg">Evening Tide</h3>
        <p className="text-muted-foreground text-sm">Harbor Lights</p>
      </LiquidGlass>
      <LiquidGlass className="flex gap-1 rounded-full p-1.5">
        <Button variant="ghost" size="icon" className="rounded-full" aria-label="Previous">
          <SkipBackIcon />
        </Button>
        <Button variant="ghost" size="icon" className="rounded-full" aria-label="Pause">
          <PauseIcon />
        </Button>
        <Button variant="ghost" size="icon" className="rounded-full" aria-label="Next">
          <SkipForwardIcon />
        </Button>
        <Button variant="ghost" size="icon" className="rounded-full" aria-label="Like">
          <HeartIcon />
        </Button>
      </LiquidGlass>
    </div>
  )
}
