'use client'

// biome-ignore lint/suspicious/noTsIgnore: gifenc ships no types; expect-error would break projects that add them
// @ts-ignore
import { applyPalette, GIFEncoder, quantize } from 'gifenc'
import { CircleIcon, DownloadIcon, SquareIcon, Trash2Icon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { useLabels, useLocale } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface GifRecorderLabels {
  record: string
  stop: string
  recording: string
  encoding: string
  ready: string
  frames: (count: number) => string
  /** The text alternative of the finished GIF. */
  preview: string
  download: string
  discard: string
  noCanvas: string
  empty: string
  tainted: string
  failed: string
}

export const defaultGifRecorderLabels: GifRecorderLabels = {
  record: 'Record',
  stop: 'Stop',
  recording: 'Recording',
  encoding: 'Encoding',
  ready: 'GIF ready',
  frames: (count) => `${count} ${count === 1 ? 'frame' : 'frames'}`,
  preview: 'The recorded GIF',
  download: 'Download',
  discard: 'Discard',
  noCanvas: 'There is no canvas to record.',
  empty: 'Nothing was recorded. Record for a little longer.',
  tainted:
    'This canvas shows images from another site, so the browser does not let it be recorded.',
  failed: 'The GIF could not be made.',
}

/** One frame: RGBA pixels as `ImageData` holds them, and how long it shows, in milliseconds. */
export interface GifFrame {
  data: Uint8ClampedArray
  width: number
  height: number
  delay: number
}

export interface EncodeGifOptions {
  /** `shared` picks one palette from a sample of frames: smaller and steadier. `frame` picks one per frame. */
  palette?: 'shared' | 'frame'
  /** From 0 to 1, after each frame. */
  onProgress?: (done: number) => void
  signal?: AbortSignal
}

/**
 * Encodes frames as a looping GIF. Gives the main thread back between frames, so the page
 * keeps painting while it works.
 */
export async function encodeGif(
  frames: GifFrame[],
  { palette = 'shared', onProgress, signal }: EncodeGifOptions = {},
): Promise<Uint8Array<ArrayBuffer>> {
  const gif = GIFEncoder()
  let shared: number[][] | null = null
  if (palette === 'shared' && frames.length) {
    // Up to eight frames spread over the clip stand in for all of it.
    const every = Math.ceil(frames.length / 8)
    const picks = frames.filter((_, i) => i % every === 0)
    const sample = new Uint8ClampedArray(picks.reduce((n, f) => n + f.data.length, 0))
    let at = 0
    for (const f of picks) {
      sample.set(f.data, at)
      at += f.data.length
    }
    shared = quantize(sample, 256)
  }
  for (const [i, frame] of frames.entries()) {
    signal?.throwIfAborted()
    const colors = shared ?? quantize(frame.data, 256)
    gif.writeFrame(applyPalette(frame.data, colors), frame.width, frame.height, {
      // A shared palette goes once, as the global one, with the first frame.
      palette: shared && i > 0 ? undefined : colors,
      // Browsers play anything under 20ms at 100ms.
      delay: Math.max(20, frame.delay),
    })
    onProgress?.((i + 1) / frames.length)
    await new Promise((resolve) => setTimeout(resolve))
  }
  gif.finish()
  return gif.bytes()
}

/** The first solid background behind `el`, so the canvas's clear pixels come out as they look. */
function backdrop(el: Element | null) {
  for (; el; el = el.parentElement) {
    const color = getComputedStyle(el).backgroundColor
    if (color && color !== 'transparent' && !/,\s*0\)$|\/\s*0\)$/.test(color)) return color
  }
  return '#fff'
}

const clock = (ms: number) => {
  const s = Math.floor(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

type Status = 'idle' | 'recording' | 'encoding' | 'done'

export interface GifRecorderProps extends React.ComponentProps<'div'> {
  /** The canvas to record. Without it, the first canvas inside the children. */
  canvasRef?: React.RefObject<HTMLCanvasElement | null>
  /** Frames a second. Default 15. */
  fps?: number
  /** It stops by itself after this many seconds. Default 10. */
  maxDuration?: number
  /** Width of the GIF in pixels. Without it, the canvas's width on screen times `scale`. */
  width?: number
  /** Size of the GIF against the canvas on screen, when no `width` is set. Default 1. */
  scale?: number
  /** One palette for the whole clip, or one per frame. Default `shared`. */
  palette?: 'shared' | 'frame'
  /** Name of the downloaded file. Default `recording.gif`. */
  fileName?: string
  labels?: Partial<GifRecorderLabels>
}

/**
 * Records a canvas to an animated GIF, in the browser. Press record, let it run, press stop
 * (or wait for the time limit); it encodes without freezing the page, then shows the GIF
 * with its size to download or discard. A canvas showing images from another site without
 * CORS cannot be read, and says so.
 */
function GifRecorder({
  canvasRef,
  fps = 15,
  maxDuration = 10,
  width,
  scale = 1,
  palette = 'shared',
  fileName = 'recording.gif',
  labels: labelsProp,
  className,
  children,
  ...props
}: GifRecorderProps) {
  const labels = useLabels('gif-recorder', defaultGifRecorderLabels, labelsProp)
  const locale = useLocale()
  const stage = React.useRef<HTMLDivElement>(null)
  const [status, setStatus] = React.useState<Status>('idle')
  const [error, setError] = React.useState('')
  const [elapsed, setElapsed] = React.useState(0)
  const [count, setCount] = React.useState(0)
  const [progress, setProgress] = React.useState(0)
  const [result, setResult] = React.useState<{ url: string; size: number } | null>(null)
  const timer = React.useRef(0)
  const frames = React.useRef<{ image: ImageData; t: number }[]>([])
  const abort = React.useRef<AbortController | null>(null)

  React.useEffect(
    () => () => {
      clearInterval(timer.current)
      abort.current?.abort()
    },
    [],
  )
  React.useEffect(() => () => (result ? URL.revokeObjectURL(result.url) : undefined), [result])

  const encode = async () => {
    clearInterval(timer.current)
    const shots = frames.current
    frames.current = []
    if (!shots.length) {
      setStatus('idle')
      setError(labels.empty)
      return
    }
    setStatus('encoding')
    setProgress(0)
    const controller = new AbortController()
    abort.current = controller
    try {
      const bytes = await encodeGif(
        shots.map(({ image, t }, i) => ({
          data: image.data,
          width: image.width,
          height: image.height,
          delay: (shots[i + 1]?.t ?? t + 1000 / fps) - t,
        })),
        { palette, onProgress: setProgress, signal: controller.signal },
      )
      const blob = new Blob([bytes], { type: 'image/gif' })
      setResult({ url: URL.createObjectURL(blob), size: blob.size })
      setStatus('done')
    } catch {
      if (controller.signal.aborted) return
      setStatus('idle')
      setError(labels.failed)
    }
  }

  const record = () => {
    setError('')
    setResult(null)
    const canvas = canvasRef?.current ?? stage.current?.querySelector('canvas')
    if (!canvas?.width || !canvas.height) return setError(labels.noCanvas)
    const w = Math.max(1, Math.round(width ?? (canvas.clientWidth || canvas.width) * scale))
    const h = Math.max(1, Math.round((w * canvas.height) / canvas.width))
    const out = document.createElement('canvas')
    out.width = w
    out.height = h
    const ctx = out.getContext('2d', { willReadFrequently: true })
    if (!ctx) return setError(labels.failed)
    const fill = backdrop(canvas)
    const t0 = performance.now()
    const grab = () => {
      const t = performance.now()
      ctx.fillStyle = fill
      ctx.fillRect(0, 0, w, h)
      ctx.drawImage(canvas, 0, 0, w, h)
      try {
        frames.current.push({ image: ctx.getImageData(0, 0, w, h), t })
      } catch {
        // Reading pixels drawn from another origin throws a SecurityError.
        clearInterval(timer.current)
        frames.current = []
        setStatus('idle')
        setError(labels.tainted)
        return
      }
      setElapsed(t - t0)
      setCount(frames.current.length)
      if (t - t0 >= maxDuration * 1000) encode()
    }
    frames.current = []
    setElapsed(0)
    setCount(0)
    setStatus('recording')
    grab()
    timer.current = window.setInterval(grab, 1000 / fps)
  }

  const discard = () => {
    setResult(null)
    setStatus('idle')
  }

  const size = result
    ? new Intl.NumberFormat(locale, {
        style: 'unit',
        unit: result.size < 1e6 ? 'kilobyte' : 'megabyte',
        maximumFractionDigits: 1,
      }).format(result.size / (result.size < 1e6 ? 1e3 : 1e6))
    : ''

  return (
    <div
      data-slot="gif-recorder"
      className={cn('flex w-full flex-col gap-3', className)}
      {...props}
    >
      <div ref={stage} data-slot="gif-recorder-stage">
        {children}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {status === 'recording' ? (
          <Button variant="outline" onClick={encode}>
            <SquareIcon className="fill-current" aria-hidden="true" />
            {labels.stop}
          </Button>
        ) : (
          <Button variant="outline" onClick={record} disabled={status === 'encoding'}>
            <CircleIcon className="fill-destructive text-destructive" aria-hidden="true" />
            {labels.record}
          </Button>
        )}
        {status === 'recording' && (
          <span className="flex items-center gap-2 text-muted-foreground text-sm tabular-nums">
            <span className="size-2 rounded-full bg-destructive motion-safe:animate-pulse" />
            <span role="timer">{clock(elapsed)}</span>
            <span>· {labels.frames(count)}</span>
          </span>
        )}
        {status === 'encoding' && (
          <span className="flex min-w-40 flex-1 items-center gap-2 text-muted-foreground text-sm">
            {labels.encoding}
            <Progress value={progress * 100} aria-label={labels.encoding} className="flex-1" />
            <span className="tabular-nums">{Math.round(progress * 100)}%</span>
          </span>
        )}
        <span aria-live="polite" className="sr-only">
          {status === 'recording'
            ? labels.recording
            : status === 'encoding'
              ? labels.encoding
              : status === 'done'
                ? `${labels.ready}, ${size}`
                : ''}
        </span>
      </div>
      {error && (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      )}
      {status === 'done' && result && (
        <div data-slot="gif-recorder-result" className="flex flex-wrap items-end gap-3">
          <img
            src={result.url}
            alt={labels.preview}
            className="max-h-60 max-w-full rounded-md border bg-muted"
          />
          <div className="flex flex-col gap-2">
            <span className="text-muted-foreground text-sm tabular-nums">
              {labels.ready} · {size}
            </span>
            <div className="flex gap-2">
              <Button asChild size="sm">
                <a href={result.url} download={fileName}>
                  <DownloadIcon aria-hidden="true" />
                  {labels.download}
                </a>
              </Button>
              <Button variant="ghost" size="sm" onClick={discard}>
                <Trash2Icon aria-hidden="true" />
                {labels.discard}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export { GifRecorder }
