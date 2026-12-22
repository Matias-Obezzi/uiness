import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { GenerationPlaceholder } from '@/components/ui/generation-placeholder'

export default function GenerationPlaceholderDemo() {
  const [run, setRun] = useState(0)
  const [progress, setProgress] = useState(0)
  const [src, setSrc] = useState<string>()

  // A pretend model: progress in uneven steps, then the image.
  useEffect(() => {
    if (!run) return
    let value = 0
    const timer = window.setInterval(() => {
      value = Math.min(1, value + 0.04 + Math.random() * 0.08)
      setProgress(value)
      if (value === 1) {
        window.clearInterval(timer)
        setSrc(`/img/gallery-${(run % 5) + 1}.png?run=${run}`)
      }
    }, 250)
    return () => window.clearInterval(timer)
  }, [run])

  const loading = run > 0 && !src
  return (
    <div className="flex w-full max-w-xs flex-col gap-3">
      <GenerationPlaceholder
        alt="A generated landscape"
        loading={loading}
        progress={progress}
        src={src}
        ratio={4 / 3}
      />
      <Button
        disabled={loading}
        onClick={() => {
          setSrc(undefined)
          setProgress(0)
          setRun((n) => n + 1)
        }}
      >
        {run ? 'Generate again' : 'Generate'}
      </Button>
    </div>
  )
}
