import { FlowField } from '@/components/ui/flow-field'
import { GifRecorder } from '@/components/ui/gif-recorder'

export default function GifRecorderDemo() {
  return (
    <GifRecorder className="max-w-xl" fps={12} maxDuration={6} scale={0.6}>
      <FlowField className="h-56 w-full rounded-xl border" />
    </GifRecorder>
  )
}
