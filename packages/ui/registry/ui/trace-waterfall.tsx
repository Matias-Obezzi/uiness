'use client'

import {
  ChevronRightIcon,
  CircleDotIcon,
  DatabaseIcon,
  GlobeIcon,
  SparklesIcon,
  WrenchIcon,
} from 'lucide-react'
import * as React from 'react'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export type SpanKind = 'llm' | 'tool' | 'retrieval' | 'http' | 'custom'

export interface TraceSpan {
  id: string
  /** The span it ran inside; leave out for the root. */
  parentId?: string
  name: string
  kind: SpanKind
  /** Milliseconds, on any clock shared by every span. */
  start: number
  end: number
  status?: 'ok' | 'error'
  attributes?: Record<string, string | number | boolean>
}

export interface TraceWaterfallLabels {
  /** Names the tree of spans. */
  trace: string
  kind: Record<SpanKind, string>
  error: string
  /** How long a span took and when it started, after the first span. */
  timing: (duration: string, offset: string) => string
  /** Shown while no span is hovered or focused. */
  total: (duration: string) => string
}

export const defaultTraceWaterfallLabels: TraceWaterfallLabels = {
  trace: 'Trace',
  kind: { llm: 'LLM', tool: 'Tool', retrieval: 'Retrieval', http: 'HTTP', custom: 'Custom' },
  error: 'Failed',
  timing: (duration, offset) => `${duration}, starts at +${offset}`,
  total: (duration) => `Total ${duration}`,
}

const kinds: Record<SpanKind, { icon: typeof SparklesIcon; color: string }> = {
  llm: { icon: SparklesIcon, color: 'var(--chart-1)' },
  tool: { icon: WrenchIcon, color: 'var(--chart-2)' },
  retrieval: { icon: DatabaseIcon, color: 'var(--chart-3)' },
  http: { icon: GlobeIcon, color: 'var(--chart-4)' },
  // Gray, so a plain wrapper span never reads as an error where --chart-5 is red.
  custom: { icon: CircleDotIcon, color: 'var(--muted-foreground)' },
}

export const formatMs = (ms: number) =>
  ms < 1000 ? `${Math.round(ms)}ms` : `${Number((ms / 1000).toFixed(2))}s`

/** A round step (1, 2 or 5 times a power of ten) that cuts `range` into about five ticks. */
export function niceStep(range: number) {
  if (range <= 0) return 1
  const rough = range / 5
  const mag = 10 ** Math.floor(Math.log10(rough))
  const norm = rough / mag
  return (norm < 1.5 ? 1 : norm < 3.5 ? 2 : norm < 7.5 ? 5 : 10) * mag
}

export interface TraceWaterfallProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  spans: TraceSpan[]
  /** Called when a span is clicked, or picked with Enter or Space. */
  onSpanSelect?: (span: TraceSpan) => void
  /** What to show for the selected span. By default, its timing and attributes. */
  renderDetails?: (span: TraceSpan) => React.ReactNode
  labels?: Partial<TraceWaterfallLabels>
}

/**
 * A trace of an agent run or a request as a waterfall: each span is a bar on one time axis,
 * nested under the span it ran inside. Parents fold away, errors turn red, hovering or focusing a
 * span reads out how long it took and when it began, and picking one opens its details. The
 * keyboard works like a tree: arrows move, right opens, left closes, Enter picks.
 */
function TraceWaterfall({
  spans,
  onSpanSelect,
  renderDetails,
  labels: labelsProp,
  className,
  ...props
}: TraceWaterfallProps) {
  const labels = useLabels('trace-waterfall', defaultTraceWaterfallLabels, labelsProp)
  const [collapsed, setCollapsed] = React.useState<Set<string>>(() => new Set())
  const [selectedId, setSelectedId] = React.useState<string | null>(null)
  const [focusedId, setFocusedId] = React.useState<string | null>(null)
  const [hoveredId, setHoveredId] = React.useState<string | null>(null)
  const items = React.useRef(new Map<string, HTMLLIElement>())

  const byId = new Map(spans.map((s) => [s.id, s]))
  const children = new Map<string | undefined, TraceSpan[]>()
  for (const s of spans) {
    const parent = s.parentId && byId.has(s.parentId) ? s.parentId : undefined
    children.set(parent, [...(children.get(parent) ?? []), s])
  }
  for (const list of children.values()) list.sort((a, b) => a.start - b.start)
  const t0 = spans.length ? Math.min(...spans.map((s) => s.start)) : 0
  const range = Math.max(spans.length ? Math.max(...spans.map((s) => s.end)) - t0 : 0, 1)
  const step = niceStep(range)
  const ticks = Array.from({ length: Math.floor(range / step) + 1 }, (_, i) => i * step)
  const share = (ms: number) => `${(ms / range) * 100}%`

  const visible: string[] = []
  const walk = (parent: string | undefined) => {
    for (const s of children.get(parent) ?? []) {
      visible.push(s.id)
      if (!collapsed.has(s.id)) walk(s.id)
    }
  }
  walk(undefined)

  const tabbable =
    focusedId && visible.includes(focusedId)
      ? focusedId
      : selectedId && visible.includes(selectedId)
        ? selectedId
        : visible[0]
  const timing = (s: TraceSpan) => labels.timing(formatMs(s.end - s.start), formatMs(s.start - t0))
  const readout = byId.get(hoveredId ?? focusedId ?? '')

  const focus = (id: string | undefined) => {
    if (!id) return
    setFocusedId(id)
    items.current.get(id)?.focus()
  }
  const setOpen = (id: string, open: boolean) => {
    const next = new Set(collapsed)
    if (open) next.delete(id)
    else next.add(id)
    setCollapsed(next)
    // Focus inside a span that folds goes to the span.
    let parent = focusedId ? byId.get(focusedId)?.parentId : undefined
    while (!open && parent) {
      if (parent === id) return focus(id)
      parent = byId.get(parent)?.parentId
    }
  }
  const select = (span: TraceSpan) => {
    setSelectedId(span.id)
    onSpanSelect?.(span)
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLUListElement>) => {
    const id = (event.target as HTMLElement).dataset.id
    const span = id ? byId.get(id) : undefined
    if (!id || !span) return
    const at = visible.indexOf(id)
    const kids = children.get(id)
    let handled = true
    switch (event.key) {
      case 'ArrowDown':
        focus(visible[at + 1])
        break
      case 'ArrowUp':
        focus(visible[at - 1])
        break
      case 'ArrowRight':
        if (kids && collapsed.has(id)) setOpen(id, true)
        else focus(kids?.[0]?.id)
        break
      case 'ArrowLeft':
        if (kids && !collapsed.has(id)) setOpen(id, false)
        else focus(span.parentId && byId.has(span.parentId) ? span.parentId : undefined)
        break
      case 'Home':
        focus(visible[0])
        break
      case 'End':
        focus(visible[visible.length - 1])
        break
      case 'Enter':
      case ' ':
        select(span)
        break
      default:
        handled = false
    }
    if (handled) event.preventDefault()
  }

  const renderSpans = (parent: string | undefined, level: number): React.ReactNode =>
    (children.get(parent) ?? []).map((span, i, list) => {
      const kids = children.get(span.id)
      const open = !!kids && !collapsed.has(span.id)
      const failed = span.status === 'error'
      const { icon: Icon, color } = kinds[span.kind]
      return (
        <li
          key={span.id}
          ref={(el) => {
            if (el) items.current.set(span.id, el)
            else items.current.delete(span.id)
          }}
          role="treeitem"
          data-slot="trace-waterfall-span"
          data-id={span.id}
          aria-label={`${span.name}, ${labels.kind[span.kind]}, ${timing(span)}${failed ? `, ${labels.error}` : ''}`}
          aria-level={level}
          aria-posinset={i + 1}
          aria-setsize={list.length}
          aria-expanded={kids ? open : undefined}
          aria-selected={span.id === selectedId}
          tabIndex={span.id === tabbable ? 0 : -1}
          className="outline-none [&:focus-visible>[data-slot=trace-waterfall-row]]:ring-2 [&:focus-visible>[data-slot=trace-waterfall-row]]:ring-ring/60 [&:focus-visible>[data-slot=trace-waterfall-row]]:ring-inset"
          onFocus={(event) => {
            if (event.target === event.currentTarget) setFocusedId(span.id)
          }}
        >
          {/* biome-ignore lint/a11y/noStaticElementInteractions: the treeitem above takes the keyboard; this is its pointer target */}
          {/* biome-ignore lint/a11y/useKeyWithClickEvents: the tree handles keys for every span */}
          <div
            data-slot="trace-waterfall-row"
            data-selected={span.id === selectedId || undefined}
            className="grid h-7 cursor-default select-none grid-cols-[minmax(9rem,14rem)_minmax(12rem,1fr)_4rem] items-center gap-2 rounded-md px-1.5 transition-colors hover:bg-accent/60 data-[selected]:bg-accent pointer-coarse:h-11"
            onClick={() => select(span)}
            onPointerEnter={() => setHoveredId(span.id)}
            onPointerLeave={() => setHoveredId(null)}
          >
            <span
              className="flex min-w-0 items-center gap-1.5"
              style={{ paddingInlineStart: (level - 1) * 12 }}
            >
              <span
                aria-hidden="true"
                className="relative flex size-4 shrink-0 items-center justify-center text-muted-foreground pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]"
                onClick={(event) => {
                  if (!kids) return
                  event.stopPropagation()
                  setOpen(span.id, !open)
                }}
              >
                {kids && (
                  <ChevronRightIcon
                    className={cn(
                      'size-3.5 transition-transform duration-(--duration-fast,150ms) motion-reduce:transition-none',
                      open && 'rotate-90',
                    )}
                  />
                )}
              </span>
              <Icon
                aria-hidden="true"
                className="size-3.5 shrink-0"
                style={{ color: failed ? 'var(--destructive)' : color }}
              />
              <span className={cn('min-w-0 truncate text-xs', failed && 'text-destructive')}>
                {span.name}
              </span>
            </span>
            <span
              aria-hidden="true"
              className="relative h-full"
              style={{
                backgroundImage: 'linear-gradient(to right, var(--border) 1px, transparent 1px)',
                backgroundSize: `${share(step)} 100%`,
              }}
            >
              <span
                className={cn(
                  'absolute inset-y-1.5 min-w-0.5 rounded-sm',
                  failed && 'bg-destructive',
                )}
                style={{
                  left: share(span.start - t0),
                  width: share(span.end - span.start),
                  backgroundColor: failed ? undefined : color,
                }}
              />
            </span>
            <span
              aria-hidden="true"
              className={cn(
                'text-right font-mono text-muted-foreground text-xs tabular-nums',
                failed && 'text-destructive',
              )}
            >
              {formatMs(span.end - span.start)}
            </span>
          </div>
          {open && (
            // biome-ignore lint/a11y/useSemanticElements: a tree's nested list is a group, by the ARIA tree pattern
            <ul role="group">{renderSpans(span.id, level + 1)}</ul>
          )}
        </li>
      )
    })

  const selected = selectedId ? byId.get(selectedId) : undefined

  return (
    <div
      data-slot="trace-waterfall"
      className={cn('flex flex-col gap-3 text-sm', className)}
      {...props}
    >
      <div className="overflow-x-auto overscroll-x-contain">
        <div className="min-w-fit">
          <div
            aria-hidden="true"
            className="grid h-8 grid-cols-[minmax(9rem,14rem)_minmax(12rem,1fr)_4rem] items-end gap-2 border-b px-1.5 pb-1 text-muted-foreground text-xs"
          >
            <span className="truncate" data-slot="trace-waterfall-readout">
              {readout ? (
                <>
                  <span className="text-foreground">{readout.name}</span> · {timing(readout)}
                </>
              ) : (
                labels.total(formatMs(range))
              )}
            </span>
            <span className="relative h-4">
              {ticks.map((t) => (
                <span
                  key={t}
                  className={cn(
                    'absolute top-0 font-mono text-[10px] tabular-nums',
                    t > 0 && '-translate-x-1/2',
                  )}
                  style={{ left: share(t) }}
                >
                  {t === 0 ? '0' : formatMs(t)}
                </span>
              ))}
            </span>
          </div>
          <ul
            // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: the ARIA tree pattern is a list with role tree
            role="tree"
            aria-label={labels.trace}
            className="flex flex-col py-1"
            onKeyDown={handleKeyDown}
          >
            {renderSpans(undefined, 1)}
          </ul>
        </div>
      </div>

      {selected && (
        <div data-slot="trace-waterfall-details" className="rounded-lg border bg-card p-3 text-xs">
          {renderDetails ? (
            renderDetails(selected)
          ) : (
            <>
              <p
                className={cn(
                  'font-medium text-sm',
                  selected.status === 'error' && 'text-destructive',
                )}
              >
                {selected.name}
              </p>
              <p className="mt-0.5 text-muted-foreground">
                {labels.kind[selected.kind]} · {timing(selected)}
                {selected.status === 'error' && ` · ${labels.error}`}
              </p>
              {selected.attributes && (
                <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                  {Object.entries(selected.attributes).map(([key, value]) => (
                    <React.Fragment key={key}>
                      <dt className="font-mono text-muted-foreground">{key}</dt>
                      <dd className="min-w-0 break-words font-mono">{String(value)}</dd>
                    </React.Fragment>
                  ))}
                </dl>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

export { TraceWaterfall }
