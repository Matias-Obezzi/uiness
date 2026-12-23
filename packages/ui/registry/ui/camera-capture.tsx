'use client'

import {
  CameraIcon,
  CameraOffIcon,
  DownloadIcon,
  FlipHorizontal2Icon,
  Grid3x3Icon,
  SwitchCameraIcon,
  TimerIcon,
  Trash2Icon,
  VideoIcon,
  XIcon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { NativeSelect } from '@/components/ui/native-select'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { Toggle } from '@/components/ui/toggle'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface CameraCaptureLabels {
  /** Shown before the camera starts. */
  intro: string
  start: string
  stop: string
  /** Shown while the browser asks for permission. */
  asking: string
  denied: string
  noCamera: string
  failed: string
  unsupported: string
  /** Name of the video. */
  preview: string
  /** Name of the camera picker. */
  camera: string
  /** A camera the browser gives no name, numbered from 1. */
  cameraName: (n: number) => string
  /** Switches between the front and back camera. */
  flip: string
  mirror: string
  grid: string
  /** The timer button, given its seconds; 0 is off. */
  timer: (seconds: number) => string
  /** Name of the filter picker, then one name per filter. */
  filter: string
  filterNone: string
  filterMono: string
  filterSepia: string
  filterVivid: string
  filterFade: string
  /** Name of the photo or video switch. */
  mode: string
  photo: string
  video: string
  takePhoto: string
  record: string
  stopRecording: string
  cancelTimer: string
  /** Read out each second of the countdown. */
  countdown: (seconds: number) => string
  /** Read out while a clip records, with its length so far. */
  recording: (time: string) => string
  photoTaken: string
  clipSaved: string
  /** Name of the strip of shots, then of each shot in it. */
  shots: string
  photoNumber: (n: number) => string
  clipNumber: (n: number) => string
  back: string
  delete: string
  download: string
}

export const defaultCameraCaptureLabels: CameraCaptureLabels = {
  intro: 'Take photos and short clips with your camera.',
  start: 'Turn on camera',
  stop: 'Turn off camera',
  asking: 'Allow camera access in the prompt from your browser.',
  denied:
    'Camera access is blocked. Click the camera or lock icon in the address bar, allow the camera, then try again.',
  noCamera: 'No camera found. Connect one, then try again.',
  failed: 'The camera could not start. Another app may be using it.',
  unsupported: 'This browser cannot use a camera here. Open the page over https.',
  preview: 'Camera preview',
  camera: 'Camera',
  cameraName: (n) => `Camera ${n}`,
  flip: 'Switch camera',
  mirror: 'Mirror',
  grid: 'Grid',
  timer: (seconds) => (seconds ? `Timer, ${seconds} seconds` : 'Timer, off'),
  filter: 'Filter',
  filterNone: 'Normal',
  filterMono: 'Mono',
  filterSepia: 'Sepia',
  filterVivid: 'Vivid',
  filterFade: 'Fade',
  mode: 'Capture mode',
  photo: 'Photo',
  video: 'Video',
  takePhoto: 'Take photo',
  record: 'Record clip',
  stopRecording: 'Stop recording',
  cancelTimer: 'Cancel timer',
  countdown: (seconds) => `${seconds}`,
  recording: (time) => `Recording, ${time}`,
  photoTaken: 'Photo taken',
  clipSaved: 'Clip saved',
  shots: 'Captured shots',
  photoNumber: (n) => `Photo ${n}`,
  clipNumber: (n) => `Clip ${n}`,
  back: 'Back to camera',
  delete: 'Delete',
  download: 'Download',
}

const FILTERS = {
  none: 'none',
  mono: 'grayscale(1)',
  sepia: 'sepia(0.8)',
  vivid: 'saturate(1.6) contrast(1.1)',
  fade: 'contrast(0.85) brightness(1.1) saturate(0.7)',
} as const
type Filter = keyof typeof FILTERS
const filterLabel = {
  none: 'filterNone',
  mono: 'filterMono',
  sepia: 'filterSepia',
  vivid: 'filterVivid',
  fade: 'filterFade',
} as const satisfies Record<Filter, keyof CameraCaptureLabels>
const TIMERS = [0, 3, 10]

type Status = 'idle' | 'asking' | 'live' | 'denied' | 'no-camera' | 'failed' | 'unsupported'
type Kind = 'photo' | 'clip'
interface Shot {
  id: number
  kind: Kind
  blob: Blob
  url: string
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
const subscribeVisibility = (onChange: () => void) => {
  document.addEventListener('visibilitychange', onChange)
  return () => document.removeEventListener('visibilitychange', onChange)
}

const errorStatus = (error: unknown): Status => {
  const name = (error as DOMException | undefined)?.name
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'denied'
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'no-camera'
  return 'failed'
}

export interface CameraCaptureProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  /** Called with each photo (JPEG) or clip (WebM or MP4, by browser) as it is taken. */
  onCapture?: (blob: Blob) => void
  /** Longest clip in seconds; recording stops by itself then. Default 30. */
  maxClipSeconds?: number
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<CameraCaptureLabels>
}

/**
 * Takes photos and short clips with the camera. The camera starts on a button press, never on
 * load, and stops on unmount and while the tab is hidden. Photos keep the mirror and filter of
 * the preview; a timer counts down first if set. Shots line up in a strip to review, download or
 * delete, and each one goes to `onCapture` as a Blob.
 */
function CameraCapture({
  onCapture,
  maxClipSeconds = 30,
  labels: labelsProp,
  className,
  ...props
}: CameraCaptureProps) {
  const labels = useLabels('camera-capture', defaultCameraCaptureLabels, labelsProp)
  const reduced = useReducedMotion()
  const hidden = React.useSyncExternalStore(
    subscribeVisibility,
    () => document.hidden,
    () => false,
  )
  const [on, setOn] = React.useState(false)
  const [status, setStatus] = React.useState<Status>('idle')
  const [cameras, setCameras] = React.useState<MediaDeviceInfo[]>([])
  // The camera asked for, by id or by side, and the one the browser gave.
  const [deviceId, setDeviceId] = React.useState('')
  const [facing, setFacing] = React.useState<'user' | 'environment'>('user')
  const [active, setActive] = React.useState<{ id: string; facing?: string }>({ id: '' })
  const [mode, setMode] = React.useState<Kind>('photo')
  const [mirror, setMirror] = React.useState(true)
  const [grid, setGrid] = React.useState(false)
  const [timer, setTimer] = React.useState(0)
  const [filter, setFilter] = React.useState<Filter>('none')
  const [count, setCount] = React.useState<number | null>(null)
  const [recording, setRecording] = React.useState(false)
  const [elapsed, setElapsed] = React.useState(0)
  const [shots, setShots] = React.useState<Shot[]>([])
  const [reviewing, setReviewing] = React.useState<number | null>(null)
  const [message, setMessage] = React.useState('')
  const videoRef = React.useRef<HTMLVideoElement>(null)
  const flashRef = React.useRef<HTMLDivElement>(null)
  const shutterRef = React.useRef<HTMLButtonElement>(null)
  const backRef = React.useRef<HTMLButtonElement>(null)
  const streamRef = React.useRef<MediaStream | null>(null)
  const recorderRef = React.useRef<MediaRecorder | null>(null)
  const countdownRef = React.useRef(0)
  const nextId = React.useRef(1)
  const shotsRef = React.useRef(shots)

  const streaming = on && !hidden
  React.useEffect(() => {
    if (!streaming) return
    const video = videoRef.current
    let stream: MediaStream | undefined
    let cancelled = false
    navigator.mediaDevices
      .getUserMedia({
        audio: false,
        video: {
          ...(deviceId ? { deviceId: { exact: deviceId } } : { facingMode: facing }),
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
      })
      .then(async (s) => {
        stream = s
        if (cancelled || !video) {
          for (const t of s.getTracks()) t.stop()
          return
        }
        streamRef.current = s
        video.srcObject = s
        await video.play().catch(() => {})
        const settings = s.getVideoTracks()[0]?.getSettings() ?? {}
        setActive({ id: settings.deviceId ?? '', facing: settings.facingMode })
        // The front camera looks like a mirror; the back one shows the scene as it is.
        setMirror(settings.facingMode !== 'environment')
        setStatus('live')
        // Names only come after permission, so the list is read now.
        const devices = await navigator.mediaDevices.enumerateDevices().catch(() => [])
        if (!cancelled) setCameras(devices.filter((d) => d.kind === 'videoinput'))
      })
      .catch((error) => {
        if (cancelled) return
        setStatus(errorStatus(error))
        setOn(false)
      })
    return () => {
      cancelled = true
      if (recorderRef.current?.state === 'recording') recorderRef.current.stop()
      for (const t of stream?.getTracks() ?? []) t.stop()
      streamRef.current = null
      if (video) video.srcObject = null
    }
  }, [streaming, deviceId, facing])

  React.useEffect(() => {
    shotsRef.current = shots
  })
  React.useEffect(
    () => () => {
      window.clearInterval(countdownRef.current)
      for (const shot of shotsRef.current) URL.revokeObjectURL(shot.url)
    },
    [],
  )
  React.useEffect(() => {
    if (reviewing !== null) backRef.current?.focus()
  }, [reviewing])

  const live = status === 'live' && !hidden

  const add = (blob: Blob, kind: Kind) => {
    const shot = { id: nextId.current++, kind, blob, url: URL.createObjectURL(blob) }
    setShots((s) => [...s, shot])
    setMessage(kind === 'photo' ? labels.photoTaken : labels.clipSaved)
    onCapture?.(blob)
  }

  const takePhoto = () => {
    const video = videoRef.current
    if (!video?.videoWidth) return
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    // shortcut: browsers without canvas filters (older Safari) save the photo unfiltered.
    ctx.filter = FILTERS[filter]
    if (mirror) {
      ctx.translate(canvas.width, 0)
      ctx.scale(-1, 1)
    }
    ctx.drawImage(video, 0, 0)
    if (!reduced)
      flashRef.current?.animate?.([{ opacity: 0.9 }, { opacity: 0 }], {
        duration: 450,
        easing: 'ease-out',
      })
    canvas.toBlob((blob) => blob && add(blob, 'photo'), 'image/jpeg', 0.92)
  }

  const startClip = async () => {
    const stream = streamRef.current
    if (!stream || typeof MediaRecorder === 'undefined') return
    // Sound is asked for only now, so taking photos never prompts for the microphone.
    const mic = await navigator.mediaDevices.getUserMedia({ audio: true }).catch(() => null)
    // shortcut: clips record the camera as it is, without the mirror or filter; draw to a canvas and record its captureStream to keep them.
    const recorder = new MediaRecorder(
      new MediaStream([...stream.getVideoTracks(), ...(mic?.getAudioTracks() ?? [])]),
    )
    const chunks: Blob[] = []
    const started = Date.now()
    const tick = window.setInterval(() => {
      const seconds = Math.floor((Date.now() - started) / 1000)
      setElapsed(seconds)
      if (seconds >= maxClipSeconds && recorder.state === 'recording') recorder.stop()
    }, 250)
    recorder.ondataavailable = (e) => chunks.push(e.data)
    recorder.onstop = () => {
      window.clearInterval(tick)
      for (const t of mic?.getTracks() ?? []) t.stop()
      recorderRef.current = null
      setRecording(false)
      if (chunks.length) add(new Blob(chunks, { type: recorder.mimeType }), 'clip')
    }
    recorderRef.current = recorder
    recorder.start()
    setElapsed(0)
    setRecording(true)
  }

  const capture = () => (mode === 'photo' ? takePhoto() : void startClip())
  const captureRef = React.useRef(capture)
  React.useLayoutEffect(() => {
    captureRef.current = capture
  })

  const cancelCountdown = () => {
    window.clearInterval(countdownRef.current)
    setCount(null)
  }

  const shoot = () => {
    if (recording) return recorderRef.current?.stop()
    if (count !== null) return cancelCountdown()
    if (!timer) return capture()
    let left = timer
    setCount(left)
    setMessage(labels.countdown(left))
    countdownRef.current = window.setInterval(() => {
      left -= 1
      if (left > 0) {
        setCount(left)
        setMessage(labels.countdown(left))
        return
      }
      cancelCountdown()
      captureRef.current()
    }, 1000)
  }

  const start = () => {
    if (on) {
      cancelCountdown()
      setOn(false)
      setStatus('idle')
      return
    }
    // No camera API outside a secure page (https or localhost).
    if (!navigator.mediaDevices?.getUserMedia) return setStatus('unsupported')
    setStatus('asking')
    setOn(true)
  }

  const remove = (shot: Shot) => {
    URL.revokeObjectURL(shot.url)
    setShots((s) => s.filter((item) => item.id !== shot.id))
    setReviewing(null)
    shutterRef.current?.focus()
  }

  const shotName = (shot: Shot, index: number) =>
    shot.kind === 'photo' ? labels.photoNumber(index + 1) : labels.clipNumber(index + 1)
  const reviewIndex = shots.findIndex((s) => s.id === reviewing)
  const review = shots[reviewIndex]
  const busy = recording || count !== null

  const notice =
    status === 'asking'
      ? labels.asking
      : status === 'denied'
        ? labels.denied
        : status === 'no-camera'
          ? labels.noCamera
          : status === 'failed'
            ? labels.failed
            : status === 'unsupported'
              ? labels.unsupported
              : labels.intro
  const problem = status !== 'idle' && status !== 'asking' && status !== 'live'

  return (
    <div
      data-slot="camera-capture"
      data-status={status}
      className={cn('flex w-full max-w-xl flex-col gap-3', className)}
      {...props}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border bg-muted">
        <video
          ref={videoRef}
          aria-label={labels.preview}
          muted
          playsInline
          className={cn(
            'absolute inset-0 size-full object-cover',
            mirror && '-scale-x-100',
            !live && 'invisible',
          )}
          style={{ filter: FILTERS[filter] }}
        />
        {live && grid && (
          <div
            aria-hidden
            data-slot="camera-capture-grid"
            className="pointer-events-none absolute inset-0"
          >
            <div className="absolute inset-x-0 top-1/3 h-1/3 border-white/60 border-y" />
            <div className="absolute inset-y-0 left-1/3 w-1/3 border-white/60 border-x" />
          </div>
        )}
        {count !== null && (
          <span
            aria-hidden
            data-slot="camera-capture-countdown"
            className="absolute inset-0 flex items-center justify-center font-semibold text-8xl text-white tabular-nums drop-shadow-lg"
          >
            {count}
          </span>
        )}
        {recording && (
          <span
            role="timer"
            aria-label={labels.recording(clock(elapsed))}
            className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 font-medium text-white text-xs tabular-nums"
          >
            <span aria-hidden className="size-2 rounded-full bg-red-500" />
            {clock(elapsed)}
          </span>
        )}
        <div
          ref={flashRef}
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-white opacity-0"
        />
        {!live && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
            {problem ? (
              <CameraOffIcon aria-hidden className="size-8 text-muted-foreground" />
            ) : (
              <CameraIcon aria-hidden className="size-8 text-muted-foreground" />
            )}
            <p aria-live="polite" className="max-w-xs text-muted-foreground text-sm">
              {notice}
            </p>
            {status !== 'asking' && status !== 'unsupported' && (
              <Button type="button" onClick={start}>
                <CameraIcon aria-hidden />
                {labels.start}
              </Button>
            )}
          </div>
        )}
        {review && (
          <section
            aria-label={shotName(review, reviewIndex)}
            data-slot="camera-capture-review"
            className="absolute inset-0 flex flex-col bg-background"
            onKeyDown={(e) => {
              if (e.key !== 'Escape') return
              e.stopPropagation()
              setReviewing(null)
              shutterRef.current?.focus()
            }}
          >
            {review.kind === 'photo' ? (
              <img
                src={review.url}
                alt={shotName(review, reviewIndex)}
                className="min-h-0 flex-1 object-contain"
              />
            ) : (
              // biome-ignore lint/a11y/useMediaCaption: a clip just recorded has no captions
              <video src={review.url} controls playsInline className="min-h-0 flex-1" />
            )}
            <div className="flex items-center gap-2 border-t p-2">
              <Button
                ref={backRef}
                type="button"
                variant="ghost"
                onClick={() => {
                  setReviewing(null)
                  shutterRef.current?.focus()
                }}
              >
                <XIcon aria-hidden />
                {labels.back}
              </Button>
              <span className="flex-1" />
              <Button type="button" variant="outline" asChild>
                <a
                  href={review.url}
                  download={`${review.kind}-${reviewIndex + 1}.${
                    review.blob.type.includes('mp4')
                      ? 'mp4'
                      : review.kind === 'photo'
                        ? 'jpg'
                        : 'webm'
                  }`}
                >
                  <DownloadIcon aria-hidden />
                  {labels.download}
                </a>
              </Button>
              <Button type="button" variant="destructive" onClick={() => remove(review)}>
                <Trash2Icon aria-hidden />
                {labels.delete}
              </Button>
            </div>
          </section>
        )}
      </div>

      {live && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <SegmentedControl
              aria-label={labels.mode}
              size="sm"
              value={mode}
              onValueChange={(value) => setMode(value as Kind)}
              disabled={busy}
            >
              <SegmentedControlItem value="photo">{labels.photo}</SegmentedControlItem>
              <SegmentedControlItem value="video">{labels.video}</SegmentedControlItem>
            </SegmentedControl>
            <span className="flex-1" />
            <NativeSelect
              aria-label={labels.filter}
              className="w-auto"
              value={filter}
              onChange={(e) => setFilter(e.target.value as Filter)}
            >
              {(Object.keys(FILTERS) as Filter[]).map((name) => (
                <option key={name} value={name}>
                  {labels[filterLabel[name]]}
                </option>
              ))}
            </NativeSelect>
            {cameras.length > 1 && !active.facing && (
              <NativeSelect
                aria-label={labels.camera}
                className="w-auto max-w-48"
                value={active.id}
                disabled={busy}
                onChange={(e) => setDeviceId(e.target.value)}
              >
                {cameras.map((camera, i) => (
                  <option key={camera.deviceId} value={camera.deviceId}>
                    {camera.label || labels.cameraName(i + 1)}
                  </option>
                ))}
              </NativeSelect>
            )}
          </div>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                aria-label={labels.timer(timer)}
                disabled={busy}
                onClick={() => setTimer(TIMERS[(TIMERS.indexOf(timer) + 1) % TIMERS.length] ?? 0)}
                className="px-2 has-[>svg]:px-2"
              >
                <TimerIcon aria-hidden />
                {timer > 0 && <span className="text-xs tabular-nums">{timer}s</span>}
              </Button>
              <Toggle aria-label={labels.grid} pressed={grid} onPressedChange={setGrid}>
                <Grid3x3Icon aria-hidden />
              </Toggle>
              <Toggle aria-label={labels.mirror} pressed={mirror} onPressedChange={setMirror}>
                <FlipHorizontal2Icon aria-hidden />
              </Toggle>
            </div>
            <button
              ref={shutterRef}
              type="button"
              data-slot="camera-capture-shutter"
              aria-label={
                recording
                  ? labels.stopRecording
                  : count !== null
                    ? labels.cancelTimer
                    : mode === 'photo'
                      ? labels.takePhoto
                      : labels.record
              }
              onClick={shoot}
              className="flex size-14 items-center justify-center rounded-full border-4 border-foreground/80 outline-none transition-transform focus-visible:ring-[3px] focus-visible:ring-ring/50 active:scale-95 motion-reduce:transition-none"
            >
              <span
                aria-hidden
                className={cn(
                  'block size-10 rounded-full transition-[border-radius,width,height] motion-reduce:transition-none',
                  mode === 'photo' ? 'bg-foreground' : 'bg-red-500',
                  recording && 'size-5 rounded-sm',
                  count !== null && 'size-5 rounded-sm bg-foreground',
                )}
              />
            </button>
            <div className="flex items-center justify-end gap-1">
              {cameras.length > 1 && active.facing && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={labels.flip}
                  disabled={busy}
                  onClick={() => {
                    setDeviceId('')
                    setFacing(active.facing === 'environment' ? 'user' : 'environment')
                  }}
                >
                  <SwitchCameraIcon aria-hidden />
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={labels.stop}
                onClick={start}
              >
                <CameraOffIcon aria-hidden />
              </Button>
            </div>
          </div>
        </>
      )}

      {shots.length > 0 && (
        <ul aria-label={labels.shots} className="flex gap-2 overflow-x-auto p-1">
          {shots.map((shot, i) => (
            <li key={shot.id} className="shrink-0">
              <button
                type="button"
                aria-label={shotName(shot, i)}
                aria-current={shot.id === reviewing ? 'true' : undefined}
                onClick={() => setReviewing(shot.id)}
                className="relative block h-14 w-18 overflow-hidden rounded-md border outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-[current=true]:ring-2 aria-[current=true]:ring-primary"
              >
                {shot.kind === 'photo' ? (
                  <img src={shot.url} alt="" className="size-full object-cover" />
                ) : (
                  <>
                    <video
                      src={shot.url}
                      muted
                      playsInline
                      preload="metadata"
                      className="size-full object-cover"
                    />
                    <VideoIcon
                      aria-hidden
                      className="absolute right-1 bottom-1 size-3.5 text-white drop-shadow"
                    />
                  </>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p role="status" className="sr-only">
        {message}
      </p>
    </div>
  )
}

export { CameraCapture }
