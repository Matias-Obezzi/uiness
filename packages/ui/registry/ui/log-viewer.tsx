'use client'

import { ArrowDownIcon, ChevronDownIcon, ChevronUpIcon, WrapTextIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { CopyButton } from '@/components/ui/copy-button'
import { Input } from '@/components/ui/input'
import { Toggle } from '@/components/ui/toggle'
import { VirtualList, type VirtualListApi } from '@/components/ui/virtual-list'
import { useLabels, useLocale } from '@/lib/labels'
import { cn } from '@/lib/utils'

export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

export interface LogLine {
  /** Stable key. Default the line's place in `lines`. */
  id?: React.Key
  level: LogLevel
  message: string
  /** When it happened, shown as hours to milliseconds. */
  time?: Date | number
}

export interface LogViewerLabels {
  /** Accessible name of the list of lines. */
  log: string
  /** Accessible name of the level filters. */
  levels: string
  debug: string
  info: string
  warn: string
  error: string
  search: string
  previous: string
  next: string
  /** Where the current match is, "3 of 12". */
  matches: (current: number, total: number) => string
  noMatches: string
  wrap: string
  jumpToLatest: string
  copyLine: string
  empty: string
}

export const defaultLogViewerLabels: LogViewerLabels = {
  log: 'Log',
  levels: 'Levels',
  debug: 'Debug',
  info: 'Info',
  warn: 'Warnings',
  error: 'Errors',
  search: 'Search logs',
  previous: 'Previous match',
  next: 'Next match',
  matches: (current: number, total: number) => `${current} of ${total}`,
  noMatches: 'No matches',
  wrap: 'Wrap lines',
  jumpToLatest: 'Jump to latest',
  copyLine: 'Copy line',
  empty: 'No lines',
}

export interface LogViewerProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  /** Every line so far. Append to it as logs stream in; only the ones on screen are drawn. */
  lines: readonly LogLine[]
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<LogViewerLabels>
}

const LEVELS: LogLevel[] = ['debug', 'info', 'warn', 'error']

const levelColor: Record<LogLevel, string> = {
  debug: 'bg-muted text-muted-foreground',
  info: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
  warn: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  error: 'bg-destructive/15 text-destructive',
}

// One line high, so measured rows only ever grow and follow-tail is not knocked off the bottom.
const ROW = 28

/** Indexes of the lines whose message contains `needle`, already lowercase. */
function findMatches(visible: readonly { line: LogLine }[], needle: string) {
  const out: number[] = []
  if (!needle) return out
  visible.forEach(({ line }, i) => {
    if (line.message.toLowerCase().includes(needle)) out.push(i)
  })
  return out
}

function Highlight({ text, query, current }: { text: string; query: string; current: boolean }) {
  if (!query) return <>{text}</>
  const lower = text.toLowerCase()
  const parts: React.ReactNode[] = []
  let at = 0
  let i = lower.indexOf(query)
  while (i !== -1) {
    if (i > at) parts.push(text.slice(at, i))
    parts.push(
      <mark
        key={i}
        className={cn(
          'rounded-[2px] text-inherit',
          current
            ? 'bg-amber-400 text-black dark:bg-amber-400'
            : 'bg-amber-200 dark:bg-amber-400/30 dark:text-foreground',
        )}
      >
        {text.slice(i, i + query.length)}
      </mark>,
    )
    at = i + query.length
    i = lower.indexOf(query, at)
  }
  if (at < text.length) parts.push(text.slice(at))
  return <>{parts}</>
}

/**
 * A terminal-like view of streaming logs. It follows new lines until you scroll up, then waits
 * with a "Jump to latest" button. Filter by level, search with next and previous, wrap long
 * lines and copy one. Only the lines on screen are drawn, so a hundred thousand stay smooth.
 * Give it a height.
 */
function LogViewer({ lines, labels: labelsProp, className, ...props }: LogViewerProps) {
  const labels = useLabels('log-viewer', defaultLogViewerLabels, labelsProp)
  const locale = useLocale()
  const formatTime = React.useMemo(() => {
    const format = new Intl.DateTimeFormat(locale, {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      fractionalSecondDigits: 3,
      hour12: false,
    })
    return (time: Date | number) => format.format(time)
  }, [locale])

  const [shown, setShown] = React.useState<Record<LogLevel, boolean>>({
    debug: true,
    info: true,
    warn: true,
    error: true,
  })
  const [query, setQuery] = React.useState('')
  const [current, setCurrent] = React.useState(0)
  const [wrap, setWrap] = React.useState(false)
  const [following, setFollowing] = React.useState(true)
  const api = React.useRef<VirtualListApi>(null)
  const lastTop = React.useRef(0)

  const counts = React.useMemo(() => {
    const out: Record<LogLevel, number> = { debug: 0, info: 0, warn: 0, error: 0 }
    for (const line of lines) out[line.level]++
    return out
  }, [lines])

  // Each visible line with its place in `lines`, for a key that survives filtering.
  const visible = React.useMemo(
    () => lines.flatMap((line, at) => (shown[line.level] ? [{ line, at }] : [])),
    [lines, shown],
  )

  const needle = query.toLowerCase()
  const matches = React.useMemo(() => findMatches(visible, needle), [visible, needle])
  const currentIndex = matches.length ? Math.min(current, matches.length - 1) : -1
  const currentLine = matches[currentIndex] ?? -1

  React.useEffect(() => {
    if (following && visible.length) api.current?.scrollToIndex(visible.length - 1, 'end')
  }, [following, visible.length])

  const goTo = (index: number, found: readonly number[]) => {
    const line = found[index]
    if (line === undefined) return
    setCurrent(index)
    setFollowing(false)
    api.current?.scrollToIndex(line, 'center')
  }

  const step = (by: number) => {
    if (!matches.length) return
    goTo((currentIndex + by + matches.length) % matches.length, matches)
  }

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 16
    // Only a scroll up pauses: new lines growing the list below do not count as leaving.
    if (atBottom) setFollowing(true)
    else if (el.scrollTop < lastTop.current) setFollowing(false)
    lastTop.current = el.scrollTop
  }

  const lineText = (line: LogLine) =>
    [line.time === undefined ? '' : formatTime(line.time), line.level.toUpperCase(), line.message]
      .filter(Boolean)
      .join(' ')

  return (
    <div
      data-slot="log-viewer"
      className={cn(
        'flex min-h-0 flex-col overflow-hidden rounded-lg border bg-card text-card-foreground',
        className,
      )}
      {...props}
    >
      <div
        data-slot="log-viewer-toolbar"
        className="flex flex-wrap items-center gap-2 border-b p-2"
      >
        {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own box model */}
        <div role="group" aria-label={labels.levels} className="flex flex-wrap gap-1">
          {LEVELS.map((level) => (
            <Toggle
              key={level}
              size="sm"
              variant="outline"
              pressed={shown[level]}
              onPressedChange={(on) => setShown((s) => ({ ...s, [level]: on }))}
              className="gap-1.5 text-xs data-[state=off]:text-muted-foreground"
            >
              {labels[level]}{' '}
              <span className="text-muted-foreground tabular-nums">{counts[level]}</span>
            </Toggle>
          ))}
        </div>
        <div className="ml-auto flex min-w-0 max-w-full items-center gap-1">
          <Input
            type="search"
            value={query}
            aria-label={labels.search}
            placeholder={labels.search}
            className="h-8 w-44 shrink"
            onChange={(e) => {
              const q = e.target.value
              setQuery(q)
              setCurrent(0)
              goTo(0, findMatches(visible, q.toLowerCase()))
            }}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return
              e.preventDefault()
              step(e.shiftKey ? -1 : 1)
            }}
          />
          <span
            role="status"
            data-slot="log-viewer-matches"
            className="min-w-14 text-center text-muted-foreground text-xs tabular-nums"
          >
            {needle
              ? matches.length
                ? labels.matches(currentIndex + 1, matches.length)
                : labels.noMatches
              : ''}
          </span>
          <Button
            size="icon"
            variant="ghost"
            className="size-8"
            aria-label={labels.previous}
            disabled={!matches.length}
            onClick={() => step(-1)}
          >
            <ChevronUpIcon />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="size-8"
            aria-label={labels.next}
            disabled={!matches.length}
            onClick={() => step(1)}
          >
            <ChevronDownIcon />
          </Button>
          <Toggle size="sm" aria-label={labels.wrap} pressed={wrap} onPressedChange={setWrap}>
            <WrapTextIcon />
          </Toggle>
        </div>
      </div>
      <div className="relative min-h-0 flex-1">
        <VirtualList
          apiRef={api}
          items={visible}
          getKey={({ line, at }) => line.id ?? at}
          itemSize={ROW}
          measure={wrap}
          aria-label={labels.log}
          onScroll={handleScroll}
          className="h-full font-mono text-xs"
          renderItem={({ line }, i) => (
            <div
              data-slot="log-viewer-line"
              data-level={line.level}
              className={cn(
                'group/line flex w-full items-start gap-2 py-1 leading-5',
                i === currentLine && 'bg-amber-500/10',
              )}
            >
              {line.time !== undefined && (
                <time
                  dateTime={new Date(line.time).toISOString()}
                  className="shrink-0 text-muted-foreground tabular-nums"
                >
                  {formatTime(line.time)}
                </time>
              )}
              <span
                className={cn(
                  'w-12 shrink-0 rounded px-1 text-center font-medium text-[10px] uppercase leading-5',
                  levelColor[line.level],
                )}
              >
                {line.level}
              </span>
              <span
                className={cn(
                  'min-w-0 flex-1',
                  wrap ? 'whitespace-pre-wrap wrap-anywhere' : 'truncate whitespace-pre',
                )}
              >
                <Highlight text={line.message} query={needle} current={i === currentLine} />
              </span>
              <CopyButton
                value={() => lineText(line)}
                label={labels.copyLine}
                className="-my-0.5 size-6 shrink-0 opacity-0 focus-visible:opacity-100 group-hover/line:opacity-100 in-focus-visible:opacity-100 pointer-coarse:opacity-100"
              />
            </div>
          )}
        />
        {visible.length === 0 && (
          <p className="pointer-events-none absolute inset-0 grid place-items-center text-muted-foreground text-sm">
            {labels.empty}
          </p>
        )}
        {!following && (
          <Button
            size="sm"
            variant="secondary"
            className="absolute right-3 bottom-3 shadow-md"
            onClick={() => setFollowing(true)}
          >
            <ArrowDownIcon />
            {labels.jumpToLatest}
          </Button>
        )}
      </div>
    </div>
  )
}

export { LogViewer }
