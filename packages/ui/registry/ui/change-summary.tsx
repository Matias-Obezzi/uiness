'use client'

import { ChevronRightIcon, TriangleAlertIcon, Undo2Icon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { diffLines } from '@/components/ui/code-comparison'
import { NumberTicker } from '@/components/ui/number-ticker'
import { useMotionReady } from '@/hooks/use-motion-ready'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export type ChangeType = 'added' | 'modified' | 'deleted' | 'renamed'

export interface Change {
  id: string
  /** A file path, a record or a setting. */
  name: string
  type: ChangeType
  /** The old name of a renamed change. */
  from?: string
  /**
   * What it was and what it is now. Text over several lines shows as a line diff, a single line
   * as before → after.
   */
  before?: string
  after?: string
  /** Why it needs a person's eye. The change is highlighted with it. */
  warning?: string
}

export interface ChangeGroup {
  id: string
  /** "Files", "Records", "Settings". */
  label: string
  changes: Change[]
}

export interface ChangeStats {
  files?: number
  /** Lines added. */
  added?: number
  /** Lines removed. */
  removed?: number
  tests?: { passed: number; total: number }
  /** How long the run took, in milliseconds. */
  duration?: number
  /** What it cost, in US dollars. */
  cost?: number
  tokens?: number
}

export interface ChangeSummaryLabels {
  /** Names the card. */
  summary: string
  files: string
  lines: string
  tests: string
  duration: string
  cost: string
  tokens: string
  /** Read out for the lines stat. */
  linesChanged: (added: number, removed: number) => string
  /** Read out for the tests stat. */
  testsPassed: (passed: number, total: number) => string
  type: Record<ChangeType, string>
  changes: (count: number) => string
  needsReview: (count: number) => string
  renamedFrom: (from: string) => string
  before: string
  after: string
  acceptAll: string
  review: string
  revert: string
  /** Names each change's revert button. */
  revertChange: (name: string) => string
}

export const defaultChangeSummaryLabels: ChangeSummaryLabels = {
  summary: 'Run summary',
  files: 'Files changed',
  lines: 'Lines',
  tests: 'Tests passed',
  duration: 'Duration',
  cost: 'Cost',
  tokens: 'Tokens',
  linesChanged: (added, removed) => `${added} added, ${removed} removed`,
  testsPassed: (passed, total) => `${passed} of ${total}`,
  type: { added: 'Added', modified: 'Modified', deleted: 'Deleted', renamed: 'Renamed' },
  changes: (count) => `${count} ${count === 1 ? 'change' : 'changes'}`,
  needsReview: (count) => `${count} ${count === 1 ? 'change needs' : 'changes need'} review`,
  renamedFrom: (from) => `from ${from}`,
  before: 'Before',
  after: 'After',
  acceptAll: 'Accept all',
  review: 'Review',
  revert: 'Revert',
  revertChange: (name) => `Revert ${name}`,
}

const typeMark: Record<ChangeType, { letter: string; tone: string }> = {
  added: { letter: 'A', tone: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' },
  modified: { letter: 'M', tone: 'bg-amber-500/10 text-amber-700 dark:text-amber-400' },
  deleted: { letter: 'D', tone: 'bg-destructive/10 text-destructive' },
  renamed: { letter: 'R', tone: 'bg-sky-500/10 text-sky-700 dark:text-sky-400' },
}

export interface ChangeSummaryProps extends Omit<React.ComponentProps<'section'>, 'children'> {
  /** One sentence on what the run did. */
  headline: React.ReactNode
  stats?: ChangeStats
  groups: ChangeGroup[]
  onAcceptAll?: () => void
  onReview?: () => void
  onRevert?: () => void
  /** Shows a revert button on each change. */
  onRevertChange?: (id: string) => void
  labels?: Partial<ChangeSummaryLabels>
}

/**
 * The card at the end of an agent run: a headline, the numbers rolling up, and what changed,
 * grouped into files, records or settings that fold open to small diffs or before and after
 * values. Changes that need review stand out, and the run can be accepted, reviewed or reverted,
 * as a whole or one change at a time.
 *
 * On mount its parts come in one after another; with reduced motion they are simply there.
 */
function ChangeSummary({
  headline,
  stats = {},
  groups,
  onAcceptAll,
  onReview,
  onRevert,
  onRevertChange,
  labels: labelsProp,
  className,
  ...props
}: ChangeSummaryProps) {
  const labels = useLabels('change-summary', defaultChangeSummaryLabels, labelsProp)
  const ref = React.useRef<HTMLElement>(null)
  const ready = useMotionReady(ref)
  const warnings = groups.flatMap((g) => g.changes).filter((c) => c.warning).length

  // Before paint, so the parts never flash in their final place first.
  React.useLayoutEffect(() => {
    if (ready !== 'armed') return
    const parts = ref.current?.querySelectorAll<HTMLElement>('[data-reveal]') ?? []
    parts.forEach((el, i) => {
      el.animate?.(
        [
          { opacity: 0, translate: '0 6px' },
          { opacity: 1, translate: '0 0' },
        ],
        { duration: 320, delay: i * 70, easing: 'cubic-bezier(0.2, 0, 0, 1)', fill: 'backwards' },
      )
    })
  }, [ready])

  const minutes = stats.duration !== undefined && stats.duration >= 60000
  const tiles = [
    stats.files !== undefined && (
      <Stat key="files" label={labels.files}>
        <NumberTicker value={stats.files} format={false} />
      </Stat>
    ),
    (stats.added !== undefined || stats.removed !== undefined) && (
      <Stat key="lines" label={labels.lines}>
        <span aria-hidden="true">
          <span className="text-emerald-700 dark:text-emerald-400">
            +<NumberTicker value={stats.added ?? 0} />
          </span>{' '}
          <span className="text-destructive">
            −<NumberTicker value={stats.removed ?? 0} />
          </span>
        </span>
        <span className="sr-only">{labels.linesChanged(stats.added ?? 0, stats.removed ?? 0)}</span>
      </Stat>
    ),
    stats.tests && (
      <Stat key="tests" label={labels.tests}>
        <span
          aria-hidden="true"
          className={cn(stats.tests.passed < stats.tests.total && 'text-destructive')}
        >
          <NumberTicker value={stats.tests.passed} format={false} />
          <span className="text-muted-foreground">/{stats.tests.total}</span>
        </span>
        <span className="sr-only">{labels.testsPassed(stats.tests.passed, stats.tests.total)}</span>
      </Stat>
    ),
    stats.duration !== undefined && (
      <Stat key="duration" label={labels.duration}>
        <NumberTicker
          value={minutes ? stats.duration / 60000 : Math.round(stats.duration / 1000)}
          decimals={minutes ? 1 : 0}
          format={{ style: 'unit', unit: minutes ? 'minute' : 'second', unitDisplay: 'narrow' }}
        />
      </Stat>
    ),
    stats.cost !== undefined && (
      <Stat key="cost" label={labels.cost}>
        <NumberTicker
          value={stats.cost}
          decimals={2}
          format={{ style: 'currency', currency: 'USD' }}
        />
      </Stat>
    ),
    stats.tokens !== undefined && (
      <Stat key="tokens" label={labels.tokens}>
        <NumberTicker
          value={stats.tokens}
          format={{ notation: 'compact', maximumFractionDigits: 1 }}
        />
      </Stat>
    ),
  ].filter(Boolean)

  return (
    <section
      ref={ref}
      data-slot="change-summary"
      aria-label={labels.summary}
      className={cn('flex flex-col gap-4 rounded-xl border bg-card p-4 text-sm', className)}
      {...props}
    >
      <p data-reveal className="font-medium text-base leading-snug">
        {headline}
      </p>
      {tiles.length > 0 && (
        <dl data-reveal className="grid grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-2">
          {tiles}
        </dl>
      )}
      {warnings > 0 && (
        <p
          data-reveal
          className="flex items-center gap-2 rounded-lg bg-amber-500/10 px-3 py-2 font-medium text-amber-800 dark:text-amber-300"
        >
          <TriangleAlertIcon aria-hidden="true" className="size-4 shrink-0" />
          {labels.needsReview(warnings)}
        </p>
      )}
      {groups.map((group) => (
        <details key={group.id} data-reveal open className="group/change rounded-lg border">
          <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg px-3 py-2 outline-none hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:min-h-11 [&::-webkit-details-marker]:hidden">
            <ChevronRightIcon
              aria-hidden="true"
              className="size-3.5 shrink-0 text-muted-foreground transition-transform group-open/change:rotate-90 motion-reduce:transition-none"
            />
            <span className="font-medium">{group.label}</span>
            <span className="text-muted-foreground text-xs">
              {labels.changes(group.changes.length)}
            </span>
          </summary>
          <ul className="flex flex-col border-t">
            {group.changes.map((change) => (
              <ChangeRow
                key={change.id}
                change={change}
                labels={labels}
                onRevert={onRevertChange && (() => onRevertChange(change.id))}
              />
            ))}
          </ul>
        </details>
      ))}
      {(onAcceptAll || onReview || onRevert) && (
        <div data-reveal className="flex flex-wrap justify-end gap-2">
          {onRevert && (
            <Button variant="ghost" onClick={onRevert} className="mr-auto text-destructive">
              <Undo2Icon aria-hidden="true" />
              {labels.revert}
            </Button>
          )}
          {onReview && (
            <Button variant="outline" onClick={onReview}>
              {labels.review}
            </Button>
          )}
          {onAcceptAll && <Button onClick={onAcceptAll}>{labels.acceptAll}</Button>}
        </div>
      )}
    </section>
  )
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-lg bg-muted/50 px-3 py-2">
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="font-semibold text-lg tabular-nums">{children}</dd>
    </div>
  )
}

function ChangeRow({
  change,
  labels,
  onRevert,
}: {
  change: Change
  labels: ChangeSummaryLabels
  onRevert?: () => void
}) {
  const { before, after } = change
  const multiline = `${before ?? ''}${after ?? ''}`.includes('\n')
  const mark = typeMark[change.type]
  return (
    <li
      className={cn(
        'flex flex-col gap-1.5 border-b px-3 py-2 last:border-b-0',
        change.warning && 'bg-amber-500/5 shadow-[inset_3px_0_0] shadow-amber-500',
      )}
    >
      <div className="flex min-w-0 items-center gap-2">
        <span
          aria-hidden="true"
          className={cn(
            'grid size-5 shrink-0 place-items-center rounded font-mono font-semibold text-[11px]',
            mark.tone,
          )}
        >
          {mark.letter}
        </span>
        <span className="sr-only">{labels.type[change.type]}:</span>
        <code className="min-w-0 truncate font-mono text-xs">{change.name}</code>
        {change.from && (
          <span className="min-w-0 truncate text-muted-foreground text-xs">
            {labels.renamedFrom(change.from)}
          </span>
        )}
        {onRevert && (
          <Button
            size="sm"
            variant="ghost"
            onClick={onRevert}
            aria-label={labels.revertChange(change.name)}
            className="ml-auto h-7 px-2"
          >
            <Undo2Icon aria-hidden="true" />
            {labels.revert}
          </Button>
        )}
      </div>
      {change.warning && (
        <p className="flex items-start gap-1.5 text-amber-800 text-xs dark:text-amber-300">
          <TriangleAlertIcon aria-hidden="true" className="mt-px size-3.5 shrink-0" />
          {change.warning}
        </p>
      )}
      {multiline ? (
        <Diff before={before ?? ''} after={after ?? ''} />
      ) : (
        (before !== undefined || after !== undefined) && (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs">
            {before !== undefined && (
              <del className="rounded bg-destructive/10 px-1.5 py-0.5 text-destructive">
                <span className="sr-only">{labels.before}: </span>
                {before}
              </del>
            )}
            {before !== undefined && after !== undefined && (
              <span aria-hidden="true" className="text-muted-foreground">
                →
              </span>
            )}
            {after !== undefined && (
              <ins className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-emerald-800 no-underline dark:text-emerald-300">
                <span className="sr-only">{labels.after}: </span>
                {after}
              </ins>
            )}
          </p>
        )
      )}
    </li>
  )
}

/** A line diff, the same `diffLines` and look as Diff Review, kept short. */
function Diff({ before, after }: { before: string; after: string }) {
  // A new file has no lines before, not one empty line; a deleted one none after.
  const lines = diffLines(before, after).filter(
    (l) =>
      !(before === '' && l.type === 'removed' && l.content === '') &&
      !(after === '' && l.type === 'added' && l.content === ''),
  )
  return (
    <pre className="max-h-40 overflow-auto rounded-md border bg-background py-1 font-mono text-xs leading-5">
      {lines.map((line, i) => (
        <div
          // biome-ignore lint/suspicious/noArrayIndexKey: lines are positional
          key={i}
          className={cn(
            'flex gap-3 px-2.5',
            line.type === 'added' && 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-300',
            line.type === 'removed' && 'bg-destructive/10 text-destructive',
          )}
        >
          <span aria-hidden="true" className="w-3 shrink-0 select-none text-muted-foreground">
            {line.type === 'added' ? '+' : line.type === 'removed' ? '−' : ' '}
          </span>
          {line.type !== 'unchanged' && (
            <span className="sr-only">{line.type === 'added' ? '+' : '−'}</span>
          )}
          <span className="whitespace-pre">{line.content || ' '}</span>
        </div>
      ))}
    </pre>
  )
}

export { ChangeSummary }
