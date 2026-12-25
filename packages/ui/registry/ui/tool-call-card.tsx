'use client'

import { CheckIcon, ChevronRightIcon, LoaderCircleIcon, WrenchIcon, XIcon } from 'lucide-react'
import * as React from 'react'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { CopyButton } from '@/components/ui/copy-button'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export type ToolCallCardStatus = 'running' | 'done' | 'error'

export interface ToolCallCardLabels {
  arguments: string
  result: string
  error: string
  copyArguments: string
  copyResult: string
  copyError: string
  showAll: string
  showLess: string
  status: Record<ToolCallCardStatus, string>
  /** How long the call took, from milliseconds. */
  duration: (ms: number) => string
}

export const defaultToolCallCardLabels: ToolCallCardLabels = {
  arguments: 'Arguments',
  result: 'Result',
  error: 'Error',
  copyArguments: 'Copy arguments',
  copyResult: 'Copy result',
  copyError: 'Copy error',
  showAll: 'Show all',
  showLess: 'Show less',
  status: { running: 'Running', done: 'Done', error: 'Failed' },
  duration: (ms) => (ms < 1000 ? `${Math.round(ms)}ms` : `${(ms / 1000).toFixed(1)}s`),
}

export interface ToolCallCardProps
  extends Omit<React.ComponentProps<typeof Collapsible>, 'children' | 'onCopy'> {
  /** The tool's name, such as `search_files`. */
  name: string
  /** Shown before the name. Default a wrench. */
  icon?: React.ReactNode
  status: ToolCallCardStatus
  /** What it was called with. An object is shown as indented JSON, a string as it is. */
  args?: unknown
  /** The line by the name. Default the arguments on one line. */
  summary?: string
  /** What it returned, shown like the arguments. */
  result?: unknown
  /** Why it failed. */
  error?: string
  /** How long it took, in milliseconds. */
  duration?: number
  /** Lines of arguments or result shown before "Show all". Default 12. */
  maxLines?: number
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<ToolCallCardLabels>
}

const asText = (value: unknown, indent?: number) =>
  typeof value === 'string' ? value : (JSON.stringify(value, null, indent) ?? String(value))

/**
 * One tool call by an agent: its name, the arguments on one line, and whether it is running,
 * done or failed, with how long it took. The header opens a body with the arguments and the
 * result in full, each with a copy button; long output is cut to a few lines with "Show all".
 */
function ToolCallCard({
  name,
  icon,
  status,
  args,
  summary,
  result,
  error,
  duration,
  maxLines = 12,
  labels: labelsProp,
  className,
  ...props
}: ToolCallCardProps) {
  const labels = useLabels('tool-call-card', defaultToolCallCardLabels, labelsProp)
  const line = summary ?? (args === undefined ? '' : asText(args))

  return (
    <Collapsible
      data-slot="tool-call-card"
      data-status={status}
      className={cn('min-w-0 rounded-lg border bg-card text-sm', className)}
      {...props}
    >
      <CollapsibleTrigger className="group relative flex w-full min-w-0 items-center gap-2 rounded-lg px-3 py-2 text-left outline-none hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:min-h-11">
        <ChevronRightIcon
          aria-hidden="true"
          className="size-3.5 shrink-0 text-muted-foreground transition-transform group-data-[state=open]:rotate-90 motion-reduce:transition-none"
        />
        <span aria-hidden="true" className="shrink-0 text-muted-foreground [&_svg]:size-4">
          {icon ?? <WrenchIcon />}
        </span>
        <code className="max-w-[60%] shrink-0 truncate font-medium font-mono text-xs">{name}</code>
        <span className="min-w-0 flex-1 truncate font-mono text-muted-foreground text-xs">
          {line}
        </span>
        <span
          className={cn(
            'flex shrink-0 items-center gap-1 text-muted-foreground text-xs tabular-nums',
            status === 'error' && 'text-destructive',
          )}
        >
          <span aria-hidden="true">
            {status === 'running' ? (
              <LoaderCircleIcon className="size-3.5 animate-spin motion-reduce:animate-[spin_1.5s_linear_infinite]" />
            ) : status === 'done' ? (
              <CheckIcon className="size-3.5" />
            ) : (
              <XIcon className="size-3.5" />
            )}
          </span>
          {/* The word is for screen readers; the icon says it at a glance, the time beside it. */}
          <span className={cn(duration !== undefined && status !== 'running' && 'sr-only')}>
            {labels.status[status]}
          </span>
          {duration !== undefined && status !== 'running' && (
            <span>{labels.duration(duration)}</span>
          )}
        </span>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="flex min-w-0 flex-col gap-3 border-t px-3 py-2.5">
          {args !== undefined && (
            <Section
              title={labels.arguments}
              copyLabel={labels.copyArguments}
              text={asText(args, 2)}
              maxLines={maxLines}
              labels={labels}
            />
          )}
          {status === 'error' && error !== undefined && (
            <Section
              title={labels.error}
              copyLabel={labels.copyError}
              text={error}
              maxLines={maxLines}
              labels={labels}
              destructive
            />
          )}
          {result !== undefined && (
            <Section
              title={labels.result}
              copyLabel={labels.copyResult}
              text={asText(result, 2)}
              maxLines={maxLines}
              labels={labels}
            />
          )}
        </div>
      </CollapsibleContent>
      <p className="sr-only" aria-live="polite">
        {status === 'running' ? '' : `${name}: ${labels.status[status]}`}
      </p>
    </Collapsible>
  )
}

function Section({
  title,
  copyLabel,
  text,
  maxLines,
  labels,
  destructive,
}: {
  title: string
  copyLabel: string
  text: string
  maxLines: number
  labels: ToolCallCardLabels
  destructive?: boolean
}) {
  const [all, setAll] = React.useState(false)
  const lines = text.split('\n')
  // One huge line (minified output) is cut by length too, about 120 characters per line.
  const short = lines
    .slice(0, maxLines)
    .join('\n')
    .slice(0, maxLines * 120)
  const cut = short.length < text.length
  const id = React.useId()

  return (
    <section aria-labelledby={id} className="flex min-w-0 flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <h4
          id={id}
          className={cn(
            'font-medium text-muted-foreground text-xs',
            destructive && 'text-destructive',
          )}
        >
          {title}
        </h4>
        <CopyButton value={text} label={copyLabel} variant="ghost" className="size-7" />
      </div>
      <pre
        className={cn(
          'max-h-96 overflow-auto rounded-md bg-muted px-2.5 py-2 font-mono text-xs leading-relaxed break-words whitespace-pre-wrap',
          destructive && 'bg-destructive/10 text-destructive',
        )}
      >
        {cut && !all ? `${short}…` : text}
      </pre>
      {cut && (
        <button
          type="button"
          aria-expanded={all}
          onClick={() => setAll(!all)}
          className="relative self-start rounded-sm text-muted-foreground text-xs underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]"
        >
          {all ? labels.showLess : labels.showAll}
        </button>
      )}
    </section>
  )
}

export { ToolCallCard }
