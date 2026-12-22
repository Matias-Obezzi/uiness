'use client'

import {
  CircleAlertIcon,
  FileArchiveIcon,
  FileCodeIcon,
  FileIcon,
  FileImageIcon,
  FileMusicIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  FileVideoCameraIcon,
  RotateCwIcon,
  XIcon,
} from 'lucide-react'
import * as React from 'react'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface Attachment {
  id: string
  /** A file picked, dropped or pasted. Images show a thumbnail made from it. */
  file?: File
  /** Name, size in bytes and MIME type, when there is no `file` or to show other ones. */
  name?: string
  size?: number
  type?: string
  /** Thumbnail of an image that is already uploaded. */
  url?: string
  /** Upload progress from 0 to 100. A ring shows until it reaches 100. */
  progress?: number
  /** Why the upload failed. Shown in place of the size, with a retry button. */
  error?: string
}

export interface AttachmentsLabels {
  /** Names the list. */
  attachments: string
  remove: (name: string) => string
  retry: (name: string) => string
  /** Names the progress ring. */
  uploading: (name: string) => string
}

export const defaultAttachmentsLabels: AttachmentsLabels = {
  attachments: 'Attachments',
  remove: (name) => `Remove ${name}`,
  retry: (name) => `Retry ${name}`,
  uploading: (name) => `Uploading ${name}`,
}

export interface AttachmentsProps extends Omit<React.ComponentProps<'ul'>, 'children'> {
  /** The files, in order. The list is yours: update it as uploads progress, fail or finish. */
  items: Attachment[]
  /** Called with the id of the file to take off. Leave out for no remove buttons. */
  onRemove?: (id: string) => void
  /** Called with the id of a failed file to send again. Leave out for no retry buttons. */
  onRetry?: (id: string) => void
  labels?: Partial<AttachmentsLabels>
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

const byExtension: Record<string, typeof FileIcon> = {}
for (const [icon, extensions] of [
  [FileArchiveIcon, 'zip rar 7z tar gz tgz bz2 xz'],
  [FileSpreadsheetIcon, 'csv tsv xls xlsx ods numbers'],
  [
    FileCodeIcon,
    'js jsx ts tsx mjs cjs json py rb go rs java kt swift c h cpp cs php sh html css scss sql yml yaml toml xml',
  ],
  [FileTextIcon, 'txt md mdx pdf doc docx rtf odt pages'],
] as const)
  for (const ext of extensions.split(' ')) byExtension[ext] = icon

/** An icon for the kind of file, from its MIME type, else its extension. */
export function fileTypeIcon(type: string, name: string) {
  if (type.startsWith('image/')) return FileImageIcon
  if (type.startsWith('video/')) return FileVideoCameraIcon
  if (type.startsWith('audio/')) return FileMusicIcon
  const ext = name.includes('.') ? (name.split('.').pop() ?? '').toLowerCase() : ''
  return byExtension[ext] ?? (type.startsWith('text/') ? FileTextIcon : FileIcon)
}

/** An object URL for the file while it is shown, revoked when it changes or goes away. */
function useObjectUrl(file: File | undefined) {
  const [url, setUrl] = React.useState<string>()
  React.useEffect(() => {
    if (!file || typeof URL.createObjectURL !== 'function') return
    const created = URL.createObjectURL(file)
    // Made here and revoked by the cleanup, so it cannot be made during render (a discarded
    // render would leak it).
    // eslint-disable-next-line react-hooks/set-state-in-effect -- publishes what this effect created
    setUrl(created)
    return () => {
      URL.revokeObjectURL(created)
      setUrl(undefined)
    }
  }, [file])
  return url
}

/**
 * The row of files above or below a prompt. Images show a thumbnail, other files an icon for
 * their kind, with the name and size. A ring fills while one uploads, a failed one says why and
 * offers to retry, and each can be removed. It shows the list you give it and calls back;
 * the uploading is yours.
 */
function Attachments({
  items,
  onRemove,
  onRetry,
  labels: labelsProp,
  className,
  ...props
}: AttachmentsProps) {
  const labels = useLabels('attachments', defaultAttachmentsLabels, labelsProp)
  if (items.length === 0) return null
  return (
    <ul
      data-slot="attachments"
      aria-label={labels.attachments}
      className={cn('flex list-none flex-wrap gap-2', className)}
      {...props}
    >
      {items.map((item) => (
        <AttachmentChip
          key={item.id}
          item={item}
          onRemove={onRemove}
          onRetry={onRetry}
          labels={labels}
        />
      ))}
    </ul>
  )
}

// A finger needs 44px; the pseudo-element reaches it without changing how the button looks.
const iconButton =
  'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50'

const RING = 2 * Math.PI * 15

function AttachmentChip({
  item,
  onRemove,
  onRetry,
  labels,
}: {
  item: Attachment
  onRemove?: (id: string) => void
  onRetry?: (id: string) => void
  labels: AttachmentsLabels
}) {
  const name = item.name ?? item.file?.name ?? ''
  const size = item.size ?? item.file?.size
  const type = item.type ?? item.file?.type ?? ''
  const objectUrl = useObjectUrl(!item.url && type.startsWith('image/') ? item.file : undefined)
  const thumbnail = item.url ?? objectUrl
  const progress = Math.min(100, Math.max(0, item.progress ?? 100))
  const uploading = !item.error && progress < 100

  return (
    <li
      data-slot="attachment"
      data-state={item.error ? 'error' : uploading ? 'uploading' : 'done'}
      className={cn(
        'flex h-14 max-w-64 items-center gap-2.5 rounded-xl border bg-background py-2 pr-1 pl-2 text-sm',
        item.error && 'border-destructive/50',
      )}
    >
      <span className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted text-muted-foreground">
        {thumbnail ? (
          // The name is written next to it, so the picture adds nothing for a screen reader.
          <img src={thumbnail} alt="" className="size-full object-cover" />
        ) : (
          React.createElement(fileTypeIcon(type, name), {
            'aria-hidden': true,
            className: 'size-5',
          })
        )}
        {uploading && (
          <span
            role="progressbar"
            aria-label={labels.uploading(name)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
            className="absolute inset-0 flex items-center justify-center bg-background/70"
          >
            <svg viewBox="0 0 36 36" aria-hidden="true" className="size-8 -rotate-90">
              <circle
                cx="18"
                cy="18"
                r="15"
                fill="none"
                strokeWidth="3"
                className="stroke-border"
              />
              <circle
                cx="18"
                cy="18"
                r="15"
                fill="none"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={RING}
                strokeDashoffset={RING * (1 - progress / 100)}
                className="stroke-primary transition-[stroke-dashoffset] duration-300 motion-reduce:transition-none"
              />
            </svg>
          </span>
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-medium" title={name}>
          {name}
        </span>
        {item.error ? (
          <span role="alert" className="flex items-center gap-1 truncate text-destructive text-xs">
            <CircleAlertIcon aria-hidden="true" className="size-3 shrink-0" />
            {item.error}
          </span>
        ) : (
          <span className="text-muted-foreground text-xs tabular-nums">
            {uploading ? `${Math.round(progress)}%` : size !== undefined && formatBytes(size)}
          </span>
        )}
      </span>
      {item.error && onRetry && (
        <button
          type="button"
          aria-label={labels.retry(name)}
          title={labels.retry(name)}
          onClick={() => onRetry(item.id)}
          className={iconButton}
        >
          <RotateCwIcon aria-hidden="true" className="size-4" />
        </button>
      )}
      {onRemove && (
        <button
          type="button"
          aria-label={labels.remove(name)}
          title={labels.remove(name)}
          onClick={() => onRemove(item.id)}
          className={iconButton}
        >
          <XIcon aria-hidden="true" className="size-4" />
        </button>
      )}
    </li>
  )
}

export { Attachments }
