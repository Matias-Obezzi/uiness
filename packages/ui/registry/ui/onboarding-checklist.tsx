'use client'

import { CheckIcon, ChevronDownIcon, XIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { confetti } from '@/components/ui/confetti'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface OnboardingChecklistLabels {
  title: string
  /** The count under the title, also read out when it changes. */
  progress: (done: number, total: number) => string
  /** Replaces the count once every task is done. */
  complete: string
  expand: string
  collapse: string
  dismiss: string
  /** Read before the title of a finished task. */
  taskDone: string
  /** Read before the title of a task still to do. */
  taskTodo: string
}

export const defaultOnboardingChecklistLabels: OnboardingChecklistLabels = {
  title: 'Get started',
  progress: (done, total) => `${done} of ${total} done`,
  complete: 'All done. You are ready to go.',
  expand: 'Show tasks',
  collapse: 'Hide tasks',
  dismiss: 'Dismiss',
  taskDone: 'Done:',
  taskTodo: 'To do:',
}

export interface OnboardingTask {
  id: string
  title: React.ReactNode
  description?: React.ReactNode
  /** Whether the task is finished. The app decides, the checklist only shows it. */
  done?: boolean
  /** A button for an unfinished task. With `href` it is a link. */
  action?: { label: React.ReactNode; href?: string }
}

const STORAGE_PREFIX = 'uiness-onboarding:'

function readDismissed(key: string) {
  try {
    return window.localStorage.getItem(STORAGE_PREFIX + key) === '1'
  } catch {
    return false
  }
}

function writeDismissed(key: string) {
  try {
    window.localStorage.setItem(STORAGE_PREFIX + key, '1')
  } catch {
    // Without storage the card comes back on the next visit, which is fine.
  }
}

export interface OnboardingChecklistProps extends Omit<React.ComponentProps<'section'>, 'title'> {
  tasks: OnboardingTask[]
  /** Called when a task's action is used, links included. */
  onTaskAction?: (id: string) => void
  /** Heading in place of the default "Get started". */
  title?: React.ReactNode
  description?: React.ReactNode
  /** Start with the tasks shown. Default true. */
  defaultOpen?: boolean
  /** Remembers the dismissal in localStorage under this name, so the card stays gone. */
  storageKey?: string
  /** Called after the card is dismissed. It can only be dismissed once every task is done. */
  onDismiss?: () => void
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<OnboardingChecklistLabels>
}

/**
 * A "get started" card: the tasks a new account still has to do, with a progress ring. It
 * celebrates the last one with confetti and can be dismissed once everything is done.
 */
function OnboardingChecklist({
  tasks,
  onTaskAction,
  title,
  description,
  defaultOpen = true,
  storageKey,
  onDismiss,
  labels: labelsProp,
  className,
  ...props
}: OnboardingChecklistProps) {
  const labels = useLabels('onboarding-checklist', defaultOnboardingChecklistLabels, labelsProp)
  const [dismissed, setDismissed] = React.useState(false)
  const [open, setOpen] = React.useState(defaultOpen)
  const ringRef = React.useRef<SVGSVGElement>(null)
  const titleId = React.useId()
  const total = tasks.length
  const done = tasks.filter((task) => task.done).length
  const complete = total > 0 && done === total

  // Read after mount so the server and the first client render agree, before paint.
  React.useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads storage before paint, see above
    if (storageKey && readDismissed(storageKey)) setDismissed(true)
  }, [storageKey])

  // Confetti only when the last task gets done here, not for a list that loads already complete.
  const wasComplete = React.useRef(complete)
  React.useEffect(() => {
    if (complete && !wasComplete.current) {
      confetti({ element: ringRef.current, particleCount: 80, spread: 70 })
    }
    wasComplete.current = complete
  }, [complete])

  if (dismissed) return null

  const dismiss = () => {
    if (storageKey) writeDismissed(storageKey)
    setDismissed(true)
    onDismiss?.()
  }

  const fraction = total ? done / total : 0

  return (
    <section
      data-slot="onboarding-checklist"
      data-complete={complete || undefined}
      aria-labelledby={titleId}
      className={cn('rounded-xl border bg-card text-card-foreground shadow-sm', className)}
      {...props}
    >
      <Collapsible open={open} onOpenChange={setOpen}>
        <header className="flex items-center gap-3 p-4">
          <svg
            ref={ringRef}
            aria-hidden="true"
            viewBox="0 0 36 36"
            className="size-10 shrink-0 -rotate-90"
          >
            <circle cx="18" cy="18" r="15" fill="none" strokeWidth="4" className="stroke-muted" />
            <circle
              cx="18"
              cy="18"
              r="15"
              fill="none"
              strokeWidth="4"
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray="100"
              strokeDashoffset={100 - fraction * 100}
              className={cn(
                'transition-[stroke-dashoffset] duration-(--duration-slow,300ms) ease-(--easing-standard,cubic-bezier(0.2,0,0,1)) motion-reduce:transition-none',
                fraction === 0 ? 'stroke-transparent' : 'stroke-primary',
              )}
            />
          </svg>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <h2 id={titleId} className="font-semibold text-base leading-tight">
              {title ?? labels.title}
            </h2>
            <p
              role="status"
              data-slot="onboarding-checklist-progress"
              className="text-muted-foreground text-sm"
            >
              {complete ? labels.complete : labels.progress(done, total)}
            </p>
          </div>
          {complete && (
            <Button variant="ghost" size="icon" aria-label={labels.dismiss} onClick={dismiss}>
              <XIcon />
            </Button>
          )}
          <CollapsibleTrigger asChild>
            <Button variant="ghost" size="icon" aria-label={open ? labels.collapse : labels.expand}>
              <ChevronDownIcon
                className={cn(
                  'transition-transform duration-(--duration-normal,200ms) motion-reduce:transition-none',
                  open && 'rotate-180',
                )}
              />
            </Button>
          </CollapsibleTrigger>
        </header>
        <CollapsibleContent>
          {description && (
            <p className="-mt-2 px-4 pb-2 text-muted-foreground text-sm">{description}</p>
          )}
          <ol className="flex flex-col border-t px-2 py-2">
            {tasks.map((task) => (
              <li
                key={task.id}
                data-slot="onboarding-checklist-task"
                data-done={task.done || undefined}
                className="flex items-start gap-3 rounded-lg p-2"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors [&_svg]:size-3.5',
                    task.done
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-muted-foreground/40',
                  )}
                >
                  {task.done && <CheckIcon strokeWidth={3} />}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <p
                    className={cn(
                      'font-medium text-sm',
                      task.done && 'text-muted-foreground line-through',
                    )}
                  >
                    <span className="sr-only">
                      {task.done ? labels.taskDone : labels.taskTodo}{' '}
                    </span>
                    {task.title}
                  </p>
                  {task.description && !task.done && (
                    <p className="text-muted-foreground text-sm">{task.description}</p>
                  )}
                </div>
                {task.action && !task.done && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="shrink-0"
                    asChild={task.action.href !== undefined}
                    onClick={() => onTaskAction?.(task.id)}
                  >
                    {task.action.href !== undefined ? (
                      <a href={task.action.href}>{task.action.label}</a>
                    ) : (
                      task.action.label
                    )}
                  </Button>
                )}
              </li>
            ))}
          </ol>
        </CollapsibleContent>
      </Collapsible>
    </section>
  )
}

export { OnboardingChecklist }
