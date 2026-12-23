import { useState } from 'react'
import { CameraCapture } from '@/components/ui/camera-capture'

export default function CameraCaptureDemo() {
  const [last, setLast] = useState<Blob | null>(null)
  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <CameraCapture maxClipSeconds={10} onCapture={setLast} />
      {last && (
        <p className="text-muted-foreground text-sm">
          Last capture: {last.type || 'unknown type'}, {Math.round(last.size / 1024)} KB
        </p>
      )}
    </div>
  )
}
