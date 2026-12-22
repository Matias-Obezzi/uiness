'use client'

import { UploadCloudIcon } from 'lucide-react'
import * as React from 'react'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

const fileCount = (count: number) => `${count} file${count === 1 ? '' : 's'}`

export interface DropzoneLabels {
  /** The prompt in the middle, when there are no children. */
  prompt: (multiple: boolean) => string
  /** Hint part for `maxSize`. The size comes formatted. */
  maxSize: (size: string) => string
  /** Hint part for `maxFiles`. */
  maxFiles: (count: number) => string
  /** The hint when nothing limits the files. */
  anyFile: string
  /** Rejection messages, also passed to `onRejected`. */
  notAccepted: (name: string) => string
  tooLarge: (name: string, size: string) => string
  tooMany: (name: string, limit: number) => string
  /** Read after a drop or a pick. */
  added: (count: number) => string
  /** Read after a drop or a pick, followed by each rejection message. */
  rejected: (count: number) => string
  /** Read when a drop held no files. */
  noFiles: string
}

export const defaultDropzoneLabels: DropzoneLabels = {
  prompt: (multiple) => `Drop ${multiple ? 'files' : 'a file'} here, or press to choose`,
  maxSize: (size) => `up to ${size} each`,
  maxFiles: (count) => `at most ${count} files`,
  anyFile: 'Any file',
  notAccepted: (name) => `${name} is not an accepted type.`,
  tooLarge: (name, size) => `${name} is larger than ${size}.`,
  tooMany: (name, limit) =>
    limit === 1
      ? `${name} was not taken: only one file at a time.`
      : `${name} was not taken: at most ${limit} files at a time.`,
  added: (count) => `${fileCount(count)} added.`,
  rejected: (count) => `${fileCount(count)} rejected:`,
  noFiles: 'No files.',
}

/** Why a file was turned away. */
export type DropzoneRejectionReason = 'type' | 'size' | 'count'

export interface DropzoneRejection {
  file: File
  reason: DropzoneRejectionReason
  /** The same thing in words, ready to show. */
  message: string
}

/** `image/*`, `image/png` and `.png` all work, comma separated, the way the `accept` attribute does. */
function matchesAccept(file: File, accept: string | undefined): boolean {
  if (!accept) return true
  const name = file.name.toLowerCase()
  const type = file.type.toLowerCase()
  return accept.split(',').some((raw) => {
    const entry = raw.trim().toLowerCase()
    if (!entry) return false
    if (entry.startsWith('.')) return name.endsWith(entry)
    if (entry.endsWith('/*')) return type.startsWith(entry.slice(0, -1))
    return type === entry
  })
}

function formatBytes(bytes: number): string {
  const units = ['B', 'kB', 'MB', 'GB']
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit++
  }
  return `${Math.round(value * 10) / 10} ${units[unit]}`
}

const NO_FILES: File[] = []

/**
 * Object URLs for the images in a list, and `null` for everything else. Revoked when the list
 * changes and when the component goes away, so nothing is left holding the file in memory.
 */
function useObjectUrls(files: File[]): (string | null)[] {
  const [urls, setUrls] = React.useState<(string | null)[]>([])

  React.useEffect(() => {
    if (typeof URL.createObjectURL !== 'function') return
    const created = files.map((file) =>
      file.type.startsWith('image/') ? URL.createObjectURL(file) : null,
    )
    // The URLs are resources created here and revoked by the cleanup below, so they cannot be
    // made during render (a discarded render would leak them).
    // eslint-disable-next-line react-hooks/set-state-in-effect -- publishes what this effect created
    setUrls(created)
    return () => {
      for (const url of created) if (url) URL.revokeObjectURL(url)
    }
  }, [files])

  return urls
}

export interface DropzoneProps
  extends Omit<
    React.ComponentProps<'div'>,
    'onDrop' | 'onDragEnter' | 'onDragOver' | 'onDragLeave'
  > {
  /** The files that made it through. */
  onFiles?: (files: File[]) => void
  /** The ones that did not, each with the reason. Never silently dropped. */
  onRejected?: (rejections: DropzoneRejection[]) => void
  /** Comma separated types or extensions, like the `accept` attribute. */
  accept?: string
  /** Take more than one file. Default false. */
  multiple?: boolean
  /** Largest file, in bytes. */
  maxSize?: number
  /** How many files at once. Only meaningful with `multiple`. */
  maxFiles?: number
  disabled?: boolean
  /** Show thumbnails of the images that were accepted. Default true. */
  preview?: boolean
  /** Shown in the middle instead of the default prompt. */
  children?: React.ReactNode
  /**
   * While a file is dragged anywhere over the page, lean toward the pointer and pull the border
   * its way, then settle with a little spring on drop. Off with reduced motion. Default true.
   */
  magnetic?: boolean
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<DropzoneLabels>
}

/** Milliseconds without a `dragover` after which the drag is taken to have left the page. */
const DRAG_IDLE = 150

/**
 * Leans the box toward a file being dragged over the page. Browsers fire `dragover` every few
 * dozen milliseconds while a drag is over the document, so silence means it left: `dragleave`
 * cannot tell leaving the window from crossing into a child everywhere. Styles are written
 * straight to the element, so the drag does not re-render anything.
 */
function useMagnet(zone: React.RefObject<HTMLDivElement | null>, on: boolean) {
  React.useEffect(() => {
    const el = zone.current
    if (!on || !el) return
    let idle = 0
    const release = () => {
      window.clearTimeout(idle)
      if (!('magnet' in el.dataset)) return
      delete el.dataset.magnet
      const from = el.style.transform
      el.style.transform = ''
      // A spring back: a curve that overshoots a touch before it settles.
      el.animate?.([{ transform: from }, { transform: 'none' }], {
        duration: 500,
        easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      })
    }
    const pull = (event: DragEvent) => {
      if (!event.dataTransfer?.types.includes('Files')) return
      const box = el.getBoundingClientRect()
      if (!box.width || !box.height) return
      // Where the pointer is from the middle, in half widths and heights, held within reach.
      const clamp = (n: number) => Math.max(-1, Math.min(1, n))
      const x = clamp((event.clientX - box.left - box.width / 2) / box.width)
      const y = clamp((event.clientY - box.top - box.height / 2) / box.height)
      el.dataset.magnet = ''
      el.style.transform = `perspective(800px) translate(${x * 6}px, ${y * 6}px) rotateX(${-y * 4}deg) rotateY(${x * 4}deg)`
      el.style.setProperty('--dropzone-x', `${(x + 1) * 50}%`)
      el.style.setProperty('--dropzone-y', `${(y + 1) * 50}%`)
      window.clearTimeout(idle)
      idle = window.setTimeout(release, DRAG_IDLE)
    }
    window.addEventListener('dragover', pull)
    window.addEventListener('drop', release)
    window.addEventListener('dragend', release)
    return () => {
      release()
      window.removeEventListener('dragover', pull)
      window.removeEventListener('drop', release)
      window.removeEventListener('dragend', release)
    }
  }, [zone, on])
}

/**
 * A box that takes files dropped from the desktop, or opens the file picker when it is
 * clicked or when space or enter is pressed on it. This one talks to the operating system
 * through the native HTML drag and drop events, so it has nothing to do with the pointer
 * dragging the other components in this registry do.
 *
 * Files that break `accept`, `maxSize` or `maxFiles` go to `onRejected` with a reason
 * attached rather than being thrown away quietly, and every outcome is read out.
 */
function Dropzone({
  onFiles,
  onRejected,
  accept,
  multiple = false,
  maxSize,
  maxFiles,
  disabled,
  preview = true,
  magnetic = true,
  labels: labelsProp,
  className,
  children,
  ref,
  ...props
}: DropzoneProps) {
  const labels = useLabels('dropzone', defaultDropzoneLabels, labelsProp)
  const input = React.useRef<HTMLInputElement>(null)
  const zone = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  useMagnet(zone, magnetic && !disabled && !reduced)
  const setZone = React.useCallback(
    (node: HTMLDivElement | null) => {
      zone.current = node
      if (typeof ref === 'function') ref(node)
      else if (ref) ref.current = node
    },
    [ref],
  )
  const [isOver, setIsOver] = React.useState(false)
  const [accepted, setAccepted] = React.useState<File[]>([])
  const [announcement, setAnnouncement] = React.useState('')
  // dragleave also fires when the pointer crosses into a child, so entries are counted
  // instead of trusted one for one. Without this the highlight flickers over any content.
  const depth = React.useRef(0)
  const previewFiles = preview ? accepted : NO_FILES
  const urls = useObjectUrls(previewFiles)
  const descriptionId = React.useId()

  const limit = multiple ? (maxFiles ?? Number.POSITIVE_INFINITY) : 1

  const intake = (list: FileList | null) => {
    if (disabled || !list) return
    const files: File[] = []
    const rejections: DropzoneRejection[] = []

    for (const file of Array.from(list)) {
      if (!matchesAccept(file, accept)) {
        rejections.push({ file, reason: 'type', message: labels.notAccepted(file.name) })
        continue
      }
      if (maxSize !== undefined && file.size > maxSize) {
        rejections.push({
          file,
          reason: 'size',
          message: labels.tooLarge(file.name, formatBytes(maxSize)),
        })
        continue
      }
      if (files.length >= limit) {
        rejections.push({
          file,
          reason: 'count',
          message: labels.tooMany(file.name, limit),
        })
        continue
      }
      files.push(file)
    }

    if (files.length > 0) {
      setAccepted(files)
      onFiles?.(files)
    }
    if (rejections.length > 0) onRejected?.(rejections)

    const taken = files.length > 0 ? labels.added(files.length) : ''
    const turned =
      rejections.length > 0
        ? `${labels.rejected(rejections.length)} ${rejections
            .map((rejection) => rejection.message)
            .join(' ')}`
        : ''
    setAnnouncement([taken, turned].filter(Boolean).join(' ') || labels.noFiles)
  }

  const open = () => {
    if (disabled) return
    input.current?.click()
  }

  return (
    <>
      {/* biome-ignore lint/a11y/useSemanticElements: a real button may not hold the previews */}
      <div
        ref={setZone}
        data-slot="dropzone"
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled ? true : undefined}
        aria-describedby={descriptionId}
        data-over={isOver ? '' : undefined}
        {...props}
        onClick={(event) => {
          props.onClick?.(event)
          if (event.defaultPrevented) return
          // `input.click()` below bubbles back up here; without this it would loop.
          if (event.target === input.current) return
          open()
        }}
        onKeyDown={(event) => {
          props.onKeyDown?.(event)
          if (event.defaultPrevented) return
          if (event.key !== ' ' && event.key !== 'Enter') return
          // Space would scroll the page and enter would submit a surrounding form.
          event.preventDefault()
          open()
        }}
        onDragEnter={(event) => {
          event.preventDefault()
          if (disabled) return
          depth.current++
          setIsOver(true)
        }}
        onDragOver={(event) => {
          // Without this the browser navigates to the file instead of handing it over.
          event.preventDefault()
          if (!disabled && event.dataTransfer) event.dataTransfer.dropEffect = 'copy'
        }}
        onDragLeave={(event) => {
          event.preventDefault()
          if (disabled) return
          depth.current = Math.max(0, depth.current - 1)
          if (depth.current === 0) setIsOver(false)
        }}
        onDrop={(event) => {
          event.preventDefault()
          depth.current = 0
          setIsOver(false)
          intake(event.dataTransfer?.files ?? null)
        }}
        className={cn(
          'relative flex w-full flex-col items-center justify-center gap-3 rounded-lg border border-input border-dashed bg-background p-6 text-center outline-none transition-[color,background-color,border-color,transform]',
          // The border pulled toward a dragged file: a solid edge that shows only near the pointer.
          'before:pointer-events-none before:absolute before:-inset-px before:rounded-[inherit] before:border-2 before:border-ring before:opacity-0 before:transition-opacity before:[mask-image:radial-gradient(10rem_circle_at_var(--dropzone-x,50%)_var(--dropzone-y,50%),#000,transparent)] data-[magnet]:before:opacity-100',
          'hover:border-ring/60 hover:bg-accent/40',
          'focus-visible:ring-[3px] focus-visible:ring-ring/50',
          'data-[over]:border-ring data-[over]:bg-accent data-[over]:text-accent-foreground',
          'aria-disabled:pointer-events-none aria-disabled:cursor-not-allowed aria-disabled:opacity-50',
          className,
        )}
      >
        {children ?? (
          <>
            <UploadCloudIcon className="size-6 text-muted-foreground" aria-hidden="true" />
            <span className="font-medium text-sm">{labels.prompt(multiple)}</span>
          </>
        )}
        <span
          id={descriptionId}
          data-slot="dropzone-hint"
          className="text-muted-foreground text-xs"
        >
          {[
            accept
              ? accept
                  .split(',')
                  .map((entry) => entry.trim())
                  .join(', ')
              : null,
            maxSize !== undefined ? labels.maxSize(formatBytes(maxSize)) : null,
            multiple && maxFiles !== undefined ? labels.maxFiles(maxFiles) : null,
          ]
            .filter(Boolean)
            .join(' · ') || labels.anyFile}
        </span>
        {preview && accepted.length > 0 ? <DropzonePreview files={accepted} urls={urls} /> : null}
        <div
          role="status"
          aria-live="polite"
          aria-atomic="true"
          data-slot="dropzone-status"
          className="sr-only"
        >
          {announcement}
        </div>
      </div>
      <input
        ref={input}
        type="file"
        data-slot="dropzone-input"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        // The box is the control: it takes the focus, is named and opens this input from code.
        // The input sits beside it, not inside, and out of the accessibility tree, so screen
        // readers find one control, not an unnamed file field nested in a button.
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
        onChange={(event) => {
          intake(event.target.files)
          // Same file twice in a row still fires a change.
          event.target.value = ''
        }}
      />
    </>
  )
}

interface DropzonePreviewProps {
  files: File[]
  /** One entry per file: the object URL for images, `null` for everything else. */
  urls: (string | null)[]
}

/** Thumbnails of what was accepted, with a name and a size for anything that is not an image. */
function DropzonePreview({ files, urls }: DropzonePreviewProps) {
  return (
    <ul data-slot="dropzone-preview" className="flex list-none flex-wrap justify-center gap-2 p-0">
      {files.map((file, index) => {
        const url = urls[index]
        return (
          <li
            key={`${file.name}:${file.size}:${file.lastModified}`}
            className="flex w-24 flex-col items-center gap-1"
          >
            {url ? (
              <img
                src={url}
                alt={file.name}
                className="size-16 rounded-md border border-input object-cover"
              />
            ) : (
              <span
                aria-hidden="true"
                className="flex size-16 items-center justify-center rounded-md border border-input bg-muted text-muted-foreground text-xs uppercase"
              >
                {file.name.split('.').pop()?.slice(0, 4)}
              </span>
            )}
            <span className="w-full truncate text-muted-foreground text-xs" title={file.name}>
              {file.name}
            </span>
            <span className="text-muted-foreground text-xs">{formatBytes(file.size)}</span>
          </li>
        )
      })}
    </ul>
  )
}

export { Dropzone }
