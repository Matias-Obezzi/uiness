'use client'

import { BrainIcon, ChevronDownIcon } from 'lucide-react'
import * as React from 'react'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Shimmer } from '@/components/ui/shimmer'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface ReasoningLabels {
  /** The heading while the model thinks. The seconds so far follow it. */
  thinking: string
  /** The heading once it is done, with how long it took. */
  thoughtFor: (seconds: number) => string
  /** The heading once it is done when the time is not known. */
  thought: string
}

export const defaultReasoningLabels: ReasoningLabels = {
  thinking: 'Thinking…',
  thoughtFor: (seconds) => `Thought for ${seconds}s`,
  thought: 'Thought',
}

export interface ReasoningProps
  extends Omit<
    React.ComponentProps<typeof Collapsible>,
    'open' | 'defaultOpen' | 'onOpenChange' | 'children'
  > {
  /** The model is thinking: the block opens, the heading shimmers and the seconds count up. */
  streaming?: boolean
  /**
   * How long it thought, in seconds, when you know it, like for a message loaded from history.
   * Leave out to time it here while `streaming` is on.
   */
  duration?: number
  /** The reasoning text, like a `StreamingMarkdown`. */
  children?: React.ReactNode
  labels?: Partial<ReasoningLabels>
}

/**
 * The thinking of a reasoning model, before its answer. While it streams, the block is open,
 * the heading shimmers and counts the seconds; when it ends it folds to "Thought for 12s", still
 * there to open. Opening or closing it by hand works at any time.
 */
function Reasoning({
  streaming = false,
  duration,
  children,
  labels: labelsProp,
  className,
  ...props
}: ReasoningProps) {
  const labels = useLabels('reasoning', defaultReasoningLabels, labelsProp)
  const [open, setOpen] = React.useState(streaming)
  const [seconds, setSeconds] = React.useState<number>()
  const [prevStreaming, setPrevStreaming] = React.useState(streaming)
  // Opens when thinking starts and folds when it ends, without taking the toggle away.
  if (prevStreaming !== streaming) {
    setPrevStreaming(streaming)
    setOpen(streaming)
    if (streaming) setSeconds(0)
  }

  React.useEffect(() => {
    if (!streaming) return
    const start = Date.now()
    const since = () => Math.round((Date.now() - start) / 1000)
    const timer = window.setInterval(() => setSeconds(since()), 1000)
    return () => {
      window.clearInterval(timer)
      // The exact time, not the last tick; at least a second, so it never reads "0s".
      setSeconds(Math.max(1, since()))
    }
  }, [streaming])

  const time = duration ?? seconds
  const done = time === undefined ? labels.thought : labels.thoughtFor(Math.round(time))

  return (
    <Collapsible
      data-slot="reasoning"
      data-streaming={streaming || undefined}
      open={open}
      onOpenChange={setOpen}
      className={cn('text-sm', className)}
      {...props}
    >
      <CollapsibleTrigger className="group relative flex items-center gap-1.5 rounded-md text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]">
        <BrainIcon aria-hidden="true" className="size-4 shrink-0" />
        {streaming ? (
          <>
            <Shimmer duration={2}>{labels.thinking}</Shimmer>
            <span className="tabular-nums">{seconds ?? 0}s</span>
          </>
        ) : (
          <span>{done}</span>
        )}
        <ChevronDownIcon
          aria-hidden="true"
          className="size-4 shrink-0 transition-transform group-data-[state=open]:rotate-180 motion-reduce:transition-none"
        />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="mt-2 ml-2 border-l-2 pl-4 text-muted-foreground">{children}</div>
      </CollapsibleContent>
      <p className="sr-only" aria-live="polite">
        {!streaming && seconds !== undefined ? done : ''}
      </p>
    </Collapsible>
  )
}

export { Reasoning }
