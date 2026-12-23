import { Send } from 'lucide-react'
import * as React from 'react'
import { MotionPath } from '@/components/ui/motion-path'
import { Slider } from '@/components/ui/slider'

const route = 'M10 90C60 90 60 20 120 20S180 80 230 70S280 20 290 10'

export default function MotionPathProgressDemo() {
  const [value, setValue] = React.useState([30])
  return (
    <div className="flex w-full max-w-md flex-col gap-6 p-6">
      <MotionPath
        path={route}
        viewBox="0 0 300 100"
        guide
        progress={(value[0] ?? 0) / 100}
        className="aspect-[3/1] w-full"
      >
        {/* The paper plane points up and to the right; turned an eighth it faces along the path. */}
        <Send aria-hidden className="size-6 rotate-45 text-primary" />
      </MotionPath>
      <Slider aria-label="Progress along the route" value={value} onValueChange={setValue} />
    </div>
  )
}
