'use client'

import { CameraIcon, CameraOffIcon, FlashlightIcon, ImageUpIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { NativeSelect } from '@/components/ui/native-select'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface QrScannerLabels {
  /** Shown before the camera starts. */
  intro: string
  start: string
  stop: string
  upload: string
  /** Name of the camera picker. */
  camera: string
  /** A camera the browser gives no name, numbered from 1. */
  cameraName: (n: number) => string
  /** Name of the flashlight toggle. */
  torch: string
  /** Name of the video. */
  preview: string
  /** Shown while the camera looks for a code. */
  aim: string
  /** Shown, and read out, after a code is read. */
  found: (value: string) => string
  notFound: string
  unsupported: string
  denied: string
  noCamera: string
  failed: string
}

export const defaultQrScannerLabels: QrScannerLabels = {
  intro: 'Scan a QR code or barcode with your camera, or upload a picture of one.',
  start: 'Start camera',
  stop: 'Stop camera',
  upload: 'Upload an image',
  camera: 'Camera',
  cameraName: (n) => `Camera ${n}`,
  torch: 'Flashlight',
  preview: 'Camera preview',
  aim: 'Point the camera at a code',
  found: (value) => `Found: ${value}`,
  notFound: 'No code found in that image.',
  unsupported: 'This browser cannot read QR codes or barcodes. Try Chrome on Android or on a Mac.',
  denied: 'Camera access is blocked. Allow it in the site settings, or upload an image.',
  noCamera: 'No camera found. Upload an image instead.',
  failed: 'The camera could not start. Upload an image instead.',
}

/** A code the browser read: its text and its format, like `qr_code` or `ean_13`. */
export interface ScanResult {
  rawValue: string
  format: string
}

// BarcodeDetector is not in TypeScript's DOM types yet, so it is typed here as far as it is used.
type Detector = { detect: (source: ImageBitmapSource) => Promise<ScanResult[]> }
type DetectorConstructor = new () => Detector

const getDetector = () =>
  (globalThis as unknown as { BarcodeDetector?: DetectorConstructor }).BarcodeDetector
const noop = () => () => {}

type Status = 'idle' | 'live' | 'denied' | 'no-camera' | 'failed'

export interface QrScannerProps extends React.ComponentProps<'div'> {
  /** Called with each code read. The same code held in view is reported once. */
  onScan: (result: ScanResult) => void
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<QrScannerLabels>
}

/**
 * Reads QR codes and barcodes with the browser's BarcodeDetector, from the camera or an uploaded
 * picture. The camera starts on a button press, never on load, and stops on unmount.
 */
function QrScanner({ onScan, labels: labelsProp, className, ...props }: QrScannerProps) {
  const labels = useLabels('qr-scanner', defaultQrScannerLabels, labelsProp)
  const reduced = useReducedMotion()
  // The server cannot know, so it renders the supported view and the browser corrects it.
  const supported = React.useSyncExternalStore(
    noop,
    () => Boolean(getDetector()),
    () => true,
  )
  const [on, setOn] = React.useState(false)
  const [status, setStatus] = React.useState<Status>('idle')
  const [message, setMessage] = React.useState('')
  const [cameras, setCameras] = React.useState<MediaDeviceInfo[]>([])
  // The camera asked for, and the one the browser gave, which differ until one is picked.
  const [deviceId, setDeviceId] = React.useState('')
  const [activeId, setActiveId] = React.useState('')
  // null when the camera has no flashlight.
  const [torch, setTorch] = React.useState<boolean | null>(null)
  const videoRef = React.useRef<HTMLVideoElement>(null)
  const trackRef = React.useRef<MediaStreamTrack | null>(null)
  const frameRef = React.useRef<HTMLDivElement>(null)
  const lineRef = React.useRef<HTMLDivElement>(null)
  const fileRef = React.useRef<HTMLInputElement>(null)

  const found = (code: ScanResult) => {
    navigator.vibrate?.(60)
    setMessage(labels.found(code.rawValue))
    onScan(code)
  }
  const foundRef = React.useRef(found)
  React.useLayoutEffect(() => {
    foundRef.current = found
  })

  React.useEffect(() => {
    const Detector = getDetector()
    if (!on || !Detector) return
    const detector = new Detector()
    const video = videoRef.current
    let stream: MediaStream | undefined
    let timer = 0
    let cancelled = false
    const last = { value: '', time: 0 }

    const run = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: deviceId ? { deviceId: { exact: deviceId } } : { facingMode: 'environment' },
        })
      } catch (error) {
        if (cancelled) return
        const name = (error as DOMException).name
        setStatus(
          name === 'NotAllowedError' || name === 'SecurityError'
            ? 'denied'
            : name === 'NotFoundError' || name === 'OverconstrainedError'
              ? 'no-camera'
              : 'failed',
        )
        setOn(false)
        return
      }
      if (cancelled || !video) return
      video.srcObject = stream
      await video.play().catch(() => {})
      const track = stream.getVideoTracks()[0] ?? null
      trackRef.current = track
      const capabilities = track?.getCapabilities?.() as { torch?: boolean } | undefined
      setTorch(capabilities?.torch ? false : null)
      setActiveId(track?.getSettings().deviceId ?? '')
      setStatus('live')
      // Names only come after permission, so the list is read now.
      navigator.mediaDevices
        .enumerateDevices()
        .then((devices) => {
          if (!cancelled) setCameras(devices.filter((d) => d.kind === 'videoinput'))
        })
        .catch(() => {})

      const tick = async () => {
        if (cancelled) return
        if (video.readyState >= 2) {
          try {
            const [code] = await detector.detect(video)
            const now = Date.now()
            // Held in view, the same code is seen every frame: report it once until it leaves.
            if (code && !cancelled && (code.rawValue !== last.value || now - last.time > 1500)) {
              foundRef.current(code)
            }
            if (code) Object.assign(last, { value: code.rawValue, time: now })
          } catch {
            // A frame the detector could not read; try the next one.
          }
        }
        timer = window.setTimeout(tick, 150)
      }
      tick()
    }
    run()

    return () => {
      cancelled = true
      clearTimeout(timer)
      for (const t of stream?.getTracks() ?? []) t.stop()
      trackRef.current = null
      if (video) video.srcObject = null
    }
  }, [on, deviceId])

  const live = status === 'live'

  // The frame breathes and a line sweeps it while the camera looks for a code.
  React.useEffect(() => {
    if (!live || reduced) return
    const frame = frameRef.current?.animate?.(
      [{ transform: 'scale(1)' }, { transform: 'scale(0.96)' }],
      {
        duration: 1200,
        iterations: Number.POSITIVE_INFINITY,
        direction: 'alternate',
        easing: 'ease-in-out',
      },
    )
    const line = lineRef.current?.animate?.(
      [{ transform: 'translateY(0%)' }, { transform: 'translateY(100%)' }],
      {
        duration: 2000,
        iterations: Number.POSITIVE_INFINITY,
        direction: 'alternate',
        easing: 'ease-in-out',
      },
    )
    return () => {
      frame?.cancel()
      line?.cancel()
    }
  }, [live, reduced])

  const toggleCamera = () => {
    setMessage('')
    if (on) {
      setOn(false)
      setStatus('idle')
      return
    }
    // No camera API outside a secure page (https or localhost).
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('failed')
      return
    }
    setStatus('idle')
    setOn(true)
  }

  const toggleTorch = async () => {
    const next = !torch
    try {
      await trackRef.current?.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      })
      setTorch(next)
    } catch {
      setTorch(null)
    }
  }

  const readFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    const Detector = getDetector()
    if (!file || !Detector) return
    try {
      const bitmap = await createImageBitmap(file)
      const [code] = await new Detector().detect(bitmap)
      bitmap.close()
      if (code) found(code)
      else setMessage(labels.notFound)
    } catch {
      setMessage(labels.notFound)
    }
  }

  const problem = !supported
    ? labels.unsupported
    : status === 'denied'
      ? labels.denied
      : status === 'no-camera'
        ? labels.noCamera
        : status === 'failed'
          ? labels.failed
          : null

  return (
    <div
      data-slot="qr-scanner"
      data-status={supported ? status : 'unsupported'}
      className={cn('flex w-full max-w-sm flex-col gap-3', className)}
      {...props}
    >
      <div className="relative aspect-square w-full overflow-hidden rounded-xl border bg-muted">
        <video
          ref={videoRef}
          aria-label={labels.preview}
          muted
          playsInline
          className={cn('absolute inset-0 size-full object-cover', !live && 'invisible')}
        />
        {live ? (
          <div
            aria-hidden
            data-slot="qr-scanner-viewfinder"
            className="pointer-events-none absolute inset-0"
          >
            {/* The shadow darkens everything outside the frame. */}
            <div
              ref={frameRef}
              className="absolute inset-[18%] rounded-lg shadow-[0_0_0_100vmax_rgb(0_0_0/0.45)]"
            >
              <span className="absolute -top-0.5 -left-0.5 size-7 rounded-tl-lg border-white border-t-4 border-l-4" />
              <span className="absolute -top-0.5 -right-0.5 size-7 rounded-tr-lg border-white border-t-4 border-r-4" />
              <span className="absolute -bottom-0.5 -left-0.5 size-7 rounded-bl-lg border-white border-b-4 border-l-4" />
              <span className="absolute -right-0.5 -bottom-0.5 size-7 rounded-br-lg border-white border-r-4 border-b-4" />
              {!reduced && (
                <div className="absolute inset-x-2 inset-y-0 overflow-hidden">
                  <div ref={lineRef} className="h-full">
                    <div className="h-0.5 rounded-full bg-primary shadow-[0_0_12px_2px_var(--primary)]" />
                  </div>
                </div>
              )}
            </div>
            <p className="absolute inset-x-0 bottom-3 text-center font-medium text-sm text-white drop-shadow">
              {labels.aim}
            </p>
          </div>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
            {problem ? (
              <CameraOffIcon aria-hidden className="size-8 text-muted-foreground" />
            ) : (
              <CameraIcon aria-hidden className="size-8 text-muted-foreground" />
            )}
            <p aria-live="polite" className="text-muted-foreground text-sm">
              {problem ?? labels.intro}
            </p>
          </div>
        )}
      </div>

      {supported && (
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant={on ? 'outline' : 'default'} onClick={toggleCamera}>
            {on ? <CameraOffIcon aria-hidden /> : <CameraIcon aria-hidden />}
            {on ? labels.stop : labels.start}
          </Button>
          <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}>
            <ImageUpIcon aria-hidden />
            {labels.upload}
          </Button>
          {live && torch !== null && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={labels.torch}
              aria-pressed={torch}
              onClick={toggleTorch}
              className="aria-pressed:bg-accent"
            >
              <FlashlightIcon aria-hidden />
            </Button>
          )}
          {live && cameras.length > 1 && (
            <NativeSelect
              aria-label={labels.camera}
              value={activeId}
              onChange={(e) => setDeviceId(e.target.value)}
            >
              {cameras.map((camera, i) => (
                <option key={camera.deviceId} value={camera.deviceId}>
                  {camera.label || labels.cameraName(i + 1)}
                </option>
              ))}
            </NativeSelect>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            tabIndex={-1}
            aria-hidden
            className="hidden"
            onChange={readFile}
          />
        </div>
      )}
      <p
        aria-live="polite"
        data-slot="qr-scanner-message"
        className="break-words text-sm empty:hidden"
      >
        {message}
      </p>
    </div>
  )
}

export { QrScanner }
