'use client'

import { CameraIcon, CircleAlertIcon, CircleCheckIcon, RotateCcwIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Dropzone, type DropzoneRejection } from '@/components/ui/dropzone'
import { ImageCropper, type ImageCropperHandle } from '@/components/ui/image-cropper'
import { cn } from '@/lib/utils'

export interface AvatarUploadContext {
  /** Aborted when the person cancels or leaves. Pass it to fetch or XHR. */
  signal: AbortSignal
  /** Report progress from 0 to 1. */
  onProgress: (progress: number) => void
}

/**
 * Sends the cropped photo. Report progress through `onProgress` and resolve when done, or return
 * an async iterable that yields progress from 0 to 1. Throw to show your message.
 */
export type AvatarUploadFn = (
  photo: Blob,
  context: AvatarUploadContext,
) => Promise<unknown> | AsyncIterable<number>

export interface FileUpload02Labels {
  change: string
  remove: string
  crop: string
  save: string
  cancel: string
  /** `{percent}` is replaced. */
  uploading: string
  done: string
  failed: string
  retry: string
}

export interface FileUpload02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  description?: React.ReactNode | null
  /** Whose photo it is: the alt text, and the initials shown when there is no photo. */
  name?: string
  /** The photo there is now. */
  defaultSrc?: string | null
  /** Types or extensions, comma separated. Default PNG, JPEG and WebP. */
  accept?: string
  /** Largest file in bytes, before cropping. Default 8 MB. */
  maxSize?: number
  /** Sends the photo for real. Without it the upload is simulated, which is handy for previews. */
  upload?: AvatarUploadFn
  /** Called with the cropped photo once it is up. */
  onUploaded?: (photo: Blob) => void
  /** Called when the photo is removed. */
  onRemove?: () => void
  labels?: Partial<FileUpload02Labels>
}

const MB = 1024 * 1024

const defaultLabels: FileUpload02Labels = {
  change: 'Upload new photo',
  remove: 'Remove',
  crop: 'Drag the circle to frame your face, and zoom to fill it.',
  save: 'Save photo',
  cancel: 'Cancel',
  uploading: 'Uploading… {percent}%',
  done: 'Photo updated',
  failed: 'The upload failed. Try again.',
  retry: 'Retry',
}

const isAsyncIterable = (value: unknown): value is AsyncIterable<number> =>
  value != null && typeof (value as AsyncIterable<number>)[Symbol.asyncIterator] === 'function'

/** Pretends to send the photo in uneven steps, the way a real network does. */
function simulate({ signal, onProgress }: AvatarUploadContext) {
  return new Promise<void>((resolve, reject) => {
    let progress = 0
    const id = setInterval(() => {
      progress = Math.min(1, progress + 0.08 * (0.5 + Math.random()))
      onProgress(progress)
      if (progress >= 1) {
        clearInterval(id)
        resolve()
      }
    }, 120)
    signal.addEventListener('abort', () => {
      clearInterval(id)
      reject(signal.reason)
    })
  })
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')

type Phase = 'idle' | 'cropping' | 'uploading' | 'done' | 'error'

/** The arc around the avatar: 2πr for r = 47 in a 100 wide box. */
const RING = 2 * Math.PI * 47

/**
 * A profile photo you change in place: drop an image on the avatar or press it to pick one, frame
 * it in a round cropper, and watch a ring around the avatar fill as the crop uploads. Failures
 * keep the crop so a retry does not mean starting over. Simulated until you pass `upload`.
 */
function FileUpload02({
  title = 'Profile photo',
  description = 'Shown on your profile, in comments and next to everything you share.',
  name = 'Ada Lovelace',
  defaultSrc = '/img/gallery-2.png',
  accept = 'image/png,image/jpeg,image/webp',
  maxSize = 8 * MB,
  upload,
  onUploaded,
  onRemove,
  labels: labelsProp,
  className,
  ...props
}: FileUpload02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const [phase, setPhase] = React.useState<Phase>('idle')
  const [src, setSrc] = React.useState<string | null>(defaultSrc)
  const [draft, setDraft] = React.useState<string | null>(null)
  const [progress, setProgress] = React.useState(0)
  const [error, setError] = React.useState<string | null>(null)
  // The last crop sent, kept so a failed upload can be retried without cropping again.
  const [sent, setSent] = React.useState<Blob | null>(null)
  const zone = React.useRef<HTMLDivElement>(null)
  const cropper = React.useRef<ImageCropperHandle>(null)
  const photo = React.useRef<File | null>(null)
  const controller = React.useRef<AbortController | null>(null)
  // Object URLs made here, revoked when replaced and on unmount so the files can be freed.
  const urls = React.useRef(new Set<string>())
  const uploadRef = React.useRef(upload)
  const onUploadedRef = React.useRef(onUploaded)
  React.useLayoutEffect(() => {
    uploadRef.current = upload
    onUploadedRef.current = onUploaded
  })
  React.useEffect(() => {
    const made = urls.current
    return () => {
      controller.current?.abort()
      for (const url of made) URL.revokeObjectURL(url)
    }
  }, [])

  const makeUrl = (blob: Blob) => {
    const url = URL.createObjectURL(blob)
    urls.current.add(url)
    return url
  }
  const dropUrl = (url: string | null) => {
    if (url && urls.current.delete(url)) URL.revokeObjectURL(url)
  }

  const pick = ([file]: File[]) => {
    if (!file) return
    dropUrl(draft)
    photo.current = file
    setError(null)
    setDraft(makeUrl(file))
    setPhase('cropping')
  }

  const reject = ([first]: DropzoneRejection[]) => {
    if (first) setError(first.message)
  }

  const send = async (blob: Blob) => {
    controller.current?.abort()
    const ctrl = new AbortController()
    controller.current = ctrl
    const { signal } = ctrl
    const onProgress = (p: number) => {
      if (!signal.aborted) setProgress(Math.max(0, Math.min(1, p)))
    }
    setProgress(0)
    setError(null)
    setPhase('uploading')
    try {
      const run = uploadRef.current
      if (run) {
        const result = run(blob, { signal, onProgress })
        if (isAsyncIterable(result)) {
          for await (const p of result) {
            if (signal.aborted) break
            onProgress(p)
          }
        } else {
          await result
        }
      } else {
        await simulate({ signal, onProgress })
      }
      if (signal.aborted) return
      setProgress(1)
      setPhase('done')
      onUploadedRef.current?.(blob)
    } catch (err) {
      if (signal.aborted) return
      setError(err instanceof Error && err.message ? err.message : labels.failed)
      setPhase('error')
    }
  }

  const save = async () => {
    const file = photo.current
    if (!file) return
    // No canvas export (old browsers, test runners): the uncropped file still works.
    const blob = (await cropper.current?.getCroppedBlob('image/png').catch(() => null)) ?? file
    setSent(blob)
    const previous = src
    setSrc(makeUrl(blob))
    dropUrl(previous)
    dropUrl(draft)
    setDraft(null)
    void send(blob)
  }

  const cancel = () => {
    dropUrl(draft)
    setDraft(null)
    photo.current = null
    setPhase('idle')
  }

  const remove = () => {
    controller.current?.abort()
    dropUrl(src)
    setSrc(null)
    setPhase('idle')
    setError(null)
    onRemove?.()
  }

  const percent = Math.round(progress * 100)
  const ringed = phase === 'uploading' || phase === 'done' || phase === 'error'

  return (
    <section
      data-slot="block-file-upload-02"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-2xl px-4 py-12 @md:px-6 @3xl:py-16">
        <div className="rounded-3xl border bg-card p-5 shadow-sm @md:p-8">
          <div className="flex flex-col items-center gap-6 text-center @lg:flex-row @lg:items-center @lg:text-left">
            <div className="relative size-32 shrink-0">
              <svg
                aria-hidden
                viewBox="0 0 100 100"
                className={cn(
                  'absolute inset-0 -rotate-90 transition-opacity duration-(--duration-slow,300ms)',
                  ringed ? 'opacity-100' : 'opacity-0',
                  phase === 'done' && 'opacity-0 delay-1000',
                )}
              >
                <circle
                  cx="50"
                  cy="50"
                  r="47"
                  fill="none"
                  strokeWidth="3"
                  className="stroke-muted"
                />
                <circle
                  data-slot="file-upload-02-ring"
                  cx="50"
                  cy="50"
                  r="47"
                  fill="none"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray={RING}
                  strokeDashoffset={RING * (1 - progress)}
                  className={cn(
                    'transition-[stroke-dashoffset,stroke] duration-(--duration-normal,200ms) ease-out motion-reduce:transition-none',
                    phase === 'error'
                      ? 'stroke-destructive'
                      : phase === 'done'
                        ? 'stroke-emerald-500'
                        : 'stroke-primary',
                  )}
                />
              </svg>
              <Dropzone
                accept={accept}
                maxSize={maxSize}
                ref={zone}
                preview={false}
                disabled={phase === 'uploading'}
                onFiles={pick}
                onRejected={reject}
                aria-label={labels.change}
                className="group/avatar absolute inset-2 size-auto gap-0 overflow-hidden rounded-full border-2 bg-muted p-0 hover:bg-muted [&_[data-slot=dropzone-hint]]:sr-only"
              >
                {src ? (
                  <img src={src} alt={name} className="size-full object-cover" />
                ) : (
                  <span aria-hidden className="font-semibold text-3xl text-muted-foreground">
                    {initials(name)}
                  </span>
                )}
                <span
                  aria-hidden
                  className="absolute inset-0 flex items-center justify-center bg-black/45 text-white opacity-0 transition-opacity group-hover/avatar:opacity-100 group-focus-visible/avatar:opacity-100 group-data-[over]/avatar:opacity-100"
                >
                  <CameraIcon className="size-6" />
                </span>
              </Dropzone>
              {phase === 'done' && (
                <CircleCheckIcon
                  aria-hidden
                  className="absolute right-1 bottom-1 size-7 rounded-full bg-background text-emerald-600 duration-(--duration-slow,300ms) animate-in zoom-in-50 motion-reduce:animate-none dark:text-emerald-400"
                />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h2 id={headingId} className="text-subheading">
                {title}
              </h2>
              {description != null && (
                <p className="mt-1 text-muted-foreground text-sm">{description}</p>
              )}
              <div className="mt-4 flex flex-wrap justify-center gap-2 @lg:justify-start">
                {phase === 'error' && sent ? (
                  <Button size="sm" onClick={() => void send(sent)}>
                    <RotateCcwIcon aria-hidden />
                    {labels.retry}
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={phase === 'uploading'}
                    onClick={() => zone.current?.click()}
                  >
                    {labels.change}
                  </Button>
                )}
                {src && phase !== 'cropping' && (
                  <Button variant="ghost" size="sm" onClick={remove}>
                    {labels.remove}
                  </Button>
                )}
              </div>
              <p
                role="status"
                aria-live="polite"
                className={cn(
                  'mt-3 min-h-5 text-sm',
                  phase === 'error' || error ? 'text-destructive' : 'text-muted-foreground',
                )}
              >
                {error ? (
                  <span className="inline-flex items-start gap-1">
                    <CircleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
                    {error}
                  </span>
                ) : phase === 'uploading' ? (
                  <span className="tabular-nums">
                    {labels.uploading.replace('{percent}', String(percent))}
                  </span>
                ) : phase === 'done' ? (
                  labels.done
                ) : null}
              </p>
            </div>
          </div>

          {phase === 'cropping' && draft && (
            <div className="mt-6 border-t pt-6 duration-(--duration-slow,300ms) animate-in fade-in-0 slide-in-from-top-2 motion-reduce:animate-none">
              <p className="mb-3 text-muted-foreground text-sm">{labels.crop}</p>
              <ImageCropper
                ref={cropper}
                src={draft}
                alt={name}
                shape="circle"
                className="mx-auto max-w-sm"
              />
              <div className="mt-4 flex justify-end gap-2">
                <Button variant="ghost" onClick={cancel}>
                  {labels.cancel}
                </Button>
                <Button onClick={() => void save()}>{labels.save}</Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export { FileUpload02 }
