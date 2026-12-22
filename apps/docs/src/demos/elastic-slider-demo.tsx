import { Volume1Icon, Volume2Icon } from 'lucide-react'
import * as React from 'react'
import { ElasticSlider } from '@/components/ui/elastic-slider'

export default function ElasticSliderDemo() {
  const [volume, setVolume] = React.useState(40)
  return (
    <div className="flex w-full max-w-xs flex-col items-center gap-3 px-8">
      <ElasticSlider
        label="Volume"
        value={volume}
        onValueChange={setVolume}
        startIcon={<Volume1Icon />}
        endIcon={<Volume2Icon />}
      />
      <p aria-hidden="true" className="text-muted-foreground text-sm tabular-nums">
        {volume}
      </p>
    </div>
  )
}
