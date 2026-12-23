import { AnimationScrubber } from '@/components/ui/animation-scrubber'
import { Meteors } from '@/components/ui/meteors'
import { SplitText } from '@/components/ui/split-text'

export default function AnimationScrubberDemo() {
  return (
    <AnimationScrubber className="w-full overflow-hidden rounded-xl border">
      <div className="relative flex h-80 items-center justify-center overflow-hidden bg-neutral-950 px-6 pb-12 text-white">
        <Meteors count={16} color="#fff" />
        <h3 className="relative max-w-sm text-balance text-center font-bold text-4xl tracking-tight">
          <SplitText text="Slow it down to see every frame" trigger="mount" />
        </h3>
      </div>
    </AnimationScrubber>
  )
}
