import { Rocket } from 'lucide-react'
import { MotionPath } from '@/components/ui/motion-path'

const loop =
  'M150 60C180 20 260 20 260 60C260 100 180 100 150 60C120 20 40 20 40 60C40 100 120 100 150 60Z'
const wave = 'M10 60C60 0 100 0 150 40S240 80 290 20'

export default function MotionPathDemo() {
  return (
    <div className="flex w-full max-w-md flex-col gap-6 p-6">
      <MotionPath
        path={loop}
        viewBox="0 0 300 120"
        guide
        duration={8}
        spacing={0.035}
        className="aspect-[5/2] w-full"
      >
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <span
            key={i}
            className="block size-3 rounded-full bg-primary"
            style={{ opacity: 1 - i * 0.15, scale: 1 - i * 0.1 }}
          />
        ))}
      </MotionPath>
      <MotionPath
        path={wave}
        viewBox="0 0 300 80"
        guide
        alternate
        duration={4}
        easing="ease-in-out"
        className="aspect-[15/4] w-full"
      >
        {/* The rocket points up and to the right; turned an eighth it faces along the path. */}
        <Rocket aria-hidden className="size-6 rotate-45 text-primary" />
      </MotionPath>
    </div>
  )
}
