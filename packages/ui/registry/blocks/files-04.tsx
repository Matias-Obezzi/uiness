'use client'

import { CopyIcon, FilmIcon, SparklesIcon, Trash2Icon } from 'lucide-react'
import * as React from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { ConfirmMorph } from '@/components/ui/confirm-morph'
import { NumberTicker } from '@/components/ui/number-ticker'
import { UsageMeter } from '@/components/ui/usage-meter'
import { cn } from '@/lib/utils'

export interface StorageCategory {
  key: string
  /** Name in the legend, like "Photos". */
  label: string
  bytes: number
  /** Any CSS color. Defaults to the chart colors, in order. */
  color?: string
}

export interface StorageFile {
  id: string
  name: string
  /** Bytes. */
  size: number
  /** The `key` of the category it counts toward. */
  category: string
}

export interface StorageSuggestion {
  id: string
  title: string
  description: string
  /** Bytes it frees. */
  bytes: number
  /** The `key` of the category the space comes from. */
  category: string
  /** The button, like "Empty trash". */
  action: string
  icon?: React.ReactNode
}

export interface Files04Labels {
  byType: string
  largest: string
  cleanUp: string
  selectAll: string
  /** The big number, like "13.6 GB free". `{amount}` is replaced by the number. */
  free: string
  deleteSelected: (count: number) => string
  /** After a cleanup, like "Freed 4 GB". */
  freed: (amount: string) => string
  /** The running total this visit, like "4 GB freed". */
  freedTotal: (amount: string) => string
  done: string
}

export interface Files04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  /** The allowance, in bytes. */
  limit?: number
  /** What fills it, by kind of file. Up to five read clearly. */
  categories?: StorageCategory[]
  /** The largest files, biggest first. */
  files?: StorageFile[]
  suggestions?: StorageSuggestion[]
  /** Deletes files. While its promise is pending the button spins; a rejection keeps them. */
  onDelete?: (ids: string[]) => unknown
  /** Runs a suggestion. While its promise is pending the button spins; a rejection keeps it. */
  onCleanup?: (id: string) => unknown
  labels?: Partial<Files04Labels>
}

const defaultLabels: Files04Labels = {
  byType: 'By type',
  largest: 'Largest files',
  cleanUp: 'Clean up',
  selectAll: 'Select all',
  free: '{amount} GB free',
  deleteSelected: (count) => (count ? `Delete ${count}` : 'Delete'),
  freed: (amount) => `Freed ${amount}`,
  freedTotal: (amount) => `${amount} freed`,
  done: 'Done',
}

const GB = 1024 ** 3

const defaultCategories: StorageCategory[] = [
  { key: 'video', label: 'Video', bytes: 38 * GB },
  { key: 'photos', label: 'Photos', bytes: 21.5 * GB },
  { key: 'docs', label: 'Documents', bytes: 8.2 * GB },
  { key: 'audio', label: 'Audio', bytes: 6.4 * GB },
  { key: 'other', label: 'Other', bytes: 12.3 * GB },
]

const defaultFiles: StorageFile[] = [
  { id: 'wedding', name: 'Wedding 4K.mov', size: 12.4 * GB, category: 'video' },
  { id: 'drone', name: 'Drone footage raw.mp4', size: 8.1 * GB, category: 'video' },
  { id: 'catalog', name: 'Lightroom catalog.lrcat', size: 3.6 * GB, category: 'photos' },
  { id: 'podcast', name: 'Podcast masters.zip', size: 2.9 * GB, category: 'audio' },
  { id: 'vm', name: 'Windows backup.img', size: 2.5 * GB, category: 'other' },
  { id: 'fig', name: 'Design system.fig', size: 1.2 * GB, category: 'docs' },
]

const defaultSuggestions: StorageSuggestion[] = [
  {
    id: 'trash',
    title: 'Trash',
    description: '214 files you already deleted.',
    bytes: 4.2 * GB,
    category: 'other',
    action: 'Empty trash',
    icon: <Trash2Icon />,
  },
  {
    id: 'duplicates',
    title: 'Duplicate photos',
    description: '86 exact copies, the newest of each kept.',
    bytes: 3.1 * GB,
    category: 'photos',
    action: 'Remove copies',
    icon: <CopyIcon />,
  },
  {
    id: 'recordings',
    title: 'Old screen recordings',
    description: '12 recordings nobody opened in a year.',
    bytes: 9.8 * GB,
    category: 'video',
    action: 'Delete them',
    icon: <FilmIcon />,
  },
]

function formatBytes(bytes: number) {
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit++
  }
  return `${value >= 10 || unit === 0 ? Math.round(value) : Math.round(value * 10) / 10} ${units[unit]}`
}

/**
 * Where the space went and how to get it back: one stacked bar by kind of file, the largest
 * files to pick and delete, and cleanup suggestions that each free a known amount. Every action
 * asks in place before it runs, and the bar, the free space and the warning follow at once.
 */
function Files04({
  title = 'Storage',
  limit = 100 * GB,
  categories: initialCategories = defaultCategories,
  files: initialFiles = defaultFiles,
  suggestions = defaultSuggestions,
  onDelete,
  onCleanup,
  labels: labelsProp,
  className,
  ...props
}: Files04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [categories, setCategories] = React.useState(initialCategories)
  const [files, setFiles] = React.useState(initialFiles)
  const [checked, setChecked] = React.useState<string[]>([])
  const [done, setDone] = React.useState<string[]>([])
  const [freed, setFreed] = React.useState(0)
  // What the last delete freed, for its result: the selection is empty by then.
  const [lastDeleted, setLastDeleted] = React.useState(0)

  const used = categories.reduce((sum, c) => sum + c.bytes, 0)
  const colorOf = (key: string) => {
    const at = categories.findIndex((c) => c.key === key)
    return categories[at]?.color ?? `var(--chart-${(Math.max(0, at) % 5) + 1})`
  }
  const biggest = Math.max(1, ...files.map((f) => f.size))
  const checkedBytes = files.filter((f) => checked.includes(f.id)).reduce((s, f) => s + f.size, 0)
  const all = files.length > 0 && checked.length === files.length

  /** Takes space off the categories it came from. */
  const free = (amounts: { category: string; bytes: number }[]) => {
    setCategories((list) =>
      list.map((c) => ({
        ...c,
        bytes: Math.max(
          0,
          c.bytes - amounts.filter((a) => a.category === c.key).reduce((s, a) => s + a.bytes, 0),
        ),
      })),
    )
    setFreed((total) => total + amounts.reduce((s, a) => s + a.bytes, 0))
  }

  const deleteChecked = async () => {
    const ids = checked
    const gone = files.filter((f) => ids.includes(f.id))
    await onDelete?.(ids)
    setFiles((list) => list.filter((f) => !ids.includes(f.id)))
    setChecked([])
    setLastDeleted(checkedBytes)
    free(gone.map((f) => ({ category: f.category, bytes: f.size })))
  }

  const [amount = '', unit = ''] = labels.free.split('{amount}')

  return (
    <section
      data-slot="block-files-04"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-5xl px-4 py-10 @xl:px-6">
        <div className="overflow-clip rounded-2xl border bg-card shadow-sm">
          <div className="grid gap-5 border-b p-5 @xl:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id={`${id}-title`} className="text-subheading">
                  {title}
                </h2>
                <p className="mt-1 font-semibold text-3xl tabular-nums tracking-tight">
                  {amount}
                  <NumberTicker
                    value={Math.max(0, limit - used) / GB}
                    from={0}
                    decimals={1}
                    duration={900}
                  />
                  {unit}
                </p>
              </div>
              {freed > 0 && (
                <p
                  role="status"
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 font-medium text-primary text-sm duration-(--duration-normal,200ms) animate-in fade-in-0 zoom-in-95 motion-reduce:animate-none"
                >
                  <SparklesIcon aria-hidden className="size-4" />
                  {labels.freedTotal(formatBytes(freed))}
                </p>
              )}
            </div>
            <UsageMeter
              label={labels.byType}
              limit={limit}
              format={formatBytes}
              segments={categories.map((c) => ({
                key: c.key,
                label: c.label,
                value: c.bytes,
                color: c.color,
              }))}
            />
          </div>

          <div className="grid @3xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <div className="p-5 @xl:p-6">
              <div className="mb-3 flex min-h-9 items-center gap-3">
                <Checkbox
                  aria-label={labels.selectAll}
                  checked={all ? true : checked.length ? 'indeterminate' : false}
                  disabled={!files.length}
                  onCheckedChange={() => setChecked(all ? [] : files.map((f) => f.id))}
                />
                <h3 className="me-auto font-medium text-sm">{labels.largest}</h3>
                <ConfirmMorph
                  size="sm"
                  disabled={!checked.length}
                  onConfirm={deleteChecked}
                  successLabel={labels.freed(formatBytes(lastDeleted))}
                >
                  {labels.deleteSelected(checked.length)}
                </ConfirmMorph>
              </div>
              <ul className="grid gap-1">
                {files.map((file) => {
                  const on = checked.includes(file.id)
                  return (
                    <li key={file.id}>
                      <label
                        htmlFor={`${id}-${file.id}`}
                        data-checked={on || undefined}
                        className="grid cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 rounded-lg px-2 py-2 transition-colors hover:bg-accent/60 data-checked:bg-primary/5 motion-reduce:transition-none"
                      >
                        <Checkbox
                          id={`${id}-${file.id}`}
                          checked={on}
                          onCheckedChange={() =>
                            setChecked((list) =>
                              on ? list.filter((c) => c !== file.id) : [...list, file.id],
                            )
                          }
                        />
                        <span className="truncate text-sm">{file.name}</span>
                        <span className="text-muted-foreground text-sm tabular-nums">
                          {formatBytes(file.size)}
                        </span>
                        <span
                          aria-hidden
                          className="col-start-2 col-end-4 h-1 rounded-full bg-muted"
                        >
                          <span
                            className="block h-full rounded-full"
                            style={{
                              width: `${(file.size / biggest) * 100}%`,
                              background: colorOf(file.category),
                            }}
                          />
                        </span>
                      </label>
                    </li>
                  )
                })}
              </ul>
            </div>

            <div className="border-t p-5 @3xl:border-s @3xl:border-t-0 @xl:p-6">
              <h3 className="mb-3 font-medium text-sm">{labels.cleanUp}</h3>
              <ul className="grid gap-3">
                {suggestions.map((s) => {
                  const isDone = done.includes(s.id)
                  return (
                    <li
                      key={s.id}
                      data-done={isDone || undefined}
                      className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-3 rounded-xl border p-4 transition-opacity data-done:opacity-60 motion-reduce:transition-none"
                    >
                      <span
                        aria-hidden
                        className="flex size-9 items-center justify-center rounded-lg [&_svg]:size-4"
                        style={{
                          background: `color-mix(in oklab, ${colorOf(s.category)} 18%, transparent)`,
                          color: colorOf(s.category),
                        }}
                      >
                        {s.icon ?? <SparklesIcon />}
                      </span>
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-baseline justify-between gap-x-2 font-medium text-sm">
                          {s.title}
                          <span className="text-muted-foreground tabular-nums">
                            {formatBytes(s.bytes)}
                          </span>
                        </p>
                        <p className="text-muted-foreground text-sm">
                          {isDone ? labels.freed(formatBytes(s.bytes)) : s.description}
                        </p>
                      </div>
                      <ConfirmMorph
                        size="sm"
                        className="col-start-2 justify-self-start"
                        disabled={isDone}
                        onConfirm={async () => {
                          await onCleanup?.(s.id)
                          setDone((list) => [...list, s.id])
                          free([{ category: s.category, bytes: s.bytes }])
                        }}
                        successLabel={labels.freed(formatBytes(s.bytes))}
                      >
                        {isDone ? labels.done : s.action}
                      </ConfirmMorph>
                    </li>
                  )
                })}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export { Files04 }
