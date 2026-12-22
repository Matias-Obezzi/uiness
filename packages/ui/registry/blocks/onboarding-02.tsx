'use client'

import {
  CheckIcon,
  FolderPlusIcon,
  type LucideIcon,
  PaletteIcon,
  PlugIcon,
  SmartphoneIcon,
  UsersIcon,
  XIcon,
} from 'lucide-react'
import * as React from 'react'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { confetti } from '@/components/ui/confetti'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface LaunchTask {
  id: string
  title: string
  description?: string
  /** The button that does the task. Using it marks the task done. */
  action: string
  /** About how long it takes, for the "minutes left" count. */
  minutes?: number
  icon?: LucideIcon
  /** A picture of what the task does, shown beside the list (inside it on narrow screens). */
  image?: { src: string; alt: string }
}

export interface Onboarding02Labels {
  title: string
  description: string
  progress: (done: number, total: number) => string
  minutesLeft: (minutes: number) => string
  /** One task's time, beside its title. */
  duration: (minutes: number) => string
  completeTitle: string
  completeDescription: string
  dismiss: string
  undo: string
  /** Read before the title of a finished task. */
  taskDone: string
}

export interface Onboarding02Props extends React.ComponentProps<'section'> {
  tasks?: LaunchTask[]
  /** Ids of the tasks already done, like a profile filled in at signup. */
  defaultDone?: string[]
  /** Called when a task's button is used. Return a promise to keep it busy until it settles. */
  onTaskAction?: (id: string) => unknown
  /** Called after the finished card is dismissed. */
  onDismiss?: () => void
  labels?: Partial<Onboarding02Labels>
}

const defaultTasks: LaunchTask[] = [
  {
    id: 'project',
    title: 'Create your first project',
    description: 'Projects hold your docs, tasks and files. Start from a blank one or a template.',
    action: 'New project',
    minutes: 2,
    icon: FolderPlusIcon,
    image: { src: '/img/gallery-1.png', alt: 'A project board with three columns' },
  },
  {
    id: 'invite',
    title: 'Invite your team',
    description: 'Work is better together. Invite people by email or share a link.',
    action: 'Invite people',
    minutes: 1,
    icon: UsersIcon,
    image: { src: '/img/gallery-2.png', alt: 'A list of teammates with their roles' },
  },
  {
    id: 'connect',
    title: 'Connect a tool',
    description: 'Bring in issues, messages and files from the tools you already use.',
    action: 'Browse integrations',
    minutes: 3,
    icon: PlugIcon,
    image: { src: '/img/gallery-3.png', alt: 'A grid of integration logos' },
  },
  {
    id: 'theme',
    title: 'Make it yours',
    description: 'Pick a theme, an accent color and how dense lists should be.',
    action: 'Open appearance',
    minutes: 1,
    icon: PaletteIcon,
    image: { src: '/img/gallery-4.png', alt: 'Light and dark themes side by side' },
  },
  {
    id: 'mobile',
    title: 'Get the mobile app',
    description: 'Get notified on the go and reply from anywhere.',
    action: 'Send me a link',
    minutes: 1,
    icon: SmartphoneIcon,
    image: { src: '/img/gallery-5.png', alt: 'The app on a phone' },
  },
]

const defaultLabels: Onboarding02Labels = {
  title: 'Welcome aboard',
  description: 'A few steps to get the most out of your workspace.',
  progress: (done, total) => `${done} of ${total} done`,
  minutesLeft: (minutes) => `About ${minutes} min left`,
  duration: (minutes) => `${minutes} min`,
  completeTitle: 'You are all set',
  completeDescription: 'Every step is done. Your workspace is ready to go.',
  dismiss: 'Dismiss',
  undo: 'Undo',
  taskDone: 'Done:',
}

/**
 * A launchpad for new accounts: a big progress ring, the setup tasks as an accordion with a
 * picture of the open one beside it, and confetti from the ring when the last one is done.
 * Doing a task opens the next one still to do, and the finished card can be dismissed.
 */
function Onboarding02({
  tasks = defaultTasks,
  defaultDone = [],
  onTaskAction,
  onDismiss,
  labels: labelsProp,
  className,
  ...props
}: Onboarding02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const reduced = useReducedMotion()
  const [done, setDone] = React.useState<string[]>(defaultDone)
  const [open, setOpen] = React.useState(
    () => tasks.find((t) => !defaultDone.includes(t.id))?.id ?? '',
  )
  const [busy, setBusy] = React.useState<string | null>(null)
  const [dismissed, setDismissed] = React.useState(false)
  const ring = React.useRef<SVGSVGElement>(null)
  const card = React.useRef<HTMLDivElement>(null)

  const total = tasks.length
  const count = tasks.filter((t) => done.includes(t.id)).length
  const complete = total > 0 && count === total
  const percent = total ? Math.round((count / total) * 100) : 0
  const minutes = tasks.reduce((sum, t) => sum + (done.includes(t.id) ? 0 : (t.minutes ?? 0)), 0)
  const shown = tasks.find((t) => t.id === open) ?? tasks.find((t) => !done.includes(t.id))

  // Confetti only when the last task gets done here, not for a list that loads complete.
  const wasComplete = React.useRef(complete)
  React.useEffect(() => {
    if (complete && !wasComplete.current) {
      confetti({ element: ring.current, particleCount: 100, spread: 90 })
    }
    wasComplete.current = complete
  }, [complete])

  const act = async (task: LaunchTask) => {
    setBusy(task.id)
    try {
      await onTaskAction?.(task.id)
    } finally {
      setBusy(null)
    }
    const next = [...done, task.id]
    setDone(next)
    // Straight on to the next task still to do, so the list reads as a path.
    setOpen(tasks.find((t) => !next.includes(t.id))?.id ?? '')
  }

  const dismiss = () => {
    const finish = () => {
      setDismissed(true)
      onDismiss?.()
    }
    const el = card.current
    if (reduced || !el || typeof el.animate !== 'function') return finish()
    el.animate(
      [
        { opacity: 1, transform: 'none' },
        { opacity: 0, transform: 'translateY(-8px) scale(0.98)' },
      ],
      { duration: 220, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' },
    ).onfinish = finish
  }

  if (dismissed) return null

  return (
    <section
      data-slot="block-onboarding-02"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-5xl px-4 py-12 @md:px-6 @3xl:py-16">
        <div ref={card} className="overflow-hidden rounded-3xl border bg-card shadow-sm">
          <header className="flex items-center gap-4 border-b p-5 @md:gap-6 @md:p-8">
            <div className="relative size-20 shrink-0 @md:size-24">
              <svg ref={ring} aria-hidden viewBox="0 0 100 100" className="size-full -rotate-90">
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  strokeWidth="10"
                  className="stroke-muted"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  strokeWidth="10"
                  strokeLinecap="round"
                  pathLength={100}
                  strokeDasharray="100"
                  strokeDashoffset={100 - percent}
                  className={cn(
                    'transition-[stroke-dashoffset] duration-700 ease-(--easing-emphasized,cubic-bezier(0.2,0,0,1)) motion-reduce:transition-none',
                    percent === 0 ? 'stroke-transparent' : 'stroke-primary',
                  )}
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center">
                {complete ? (
                  <CheckIcon
                    aria-hidden
                    strokeWidth={3}
                    className="size-8 text-primary duration-(--duration-slow,300ms) animate-in zoom-in-50 motion-reduce:animate-none"
                  />
                ) : (
                  <span aria-hidden className="font-semibold text-lg tabular-nums @md:text-xl">
                    {percent}%
                  </span>
                )}
              </span>
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <h2 id={`${id}-title`} className="text-heading">
                {complete ? labels.completeTitle : labels.title}
              </h2>
              <p className="text-muted-foreground">
                {complete ? labels.completeDescription : labels.description}
              </p>
              <p role="status" className="text-muted-foreground text-sm tabular-nums">
                {labels.progress(count, total)}
                {!complete && minutes > 0 && <> · {labels.minutesLeft(minutes)}</>}
              </p>
            </div>
            {complete && (
              <Button variant="outline" onClick={dismiss} className="shrink-0">
                <XIcon aria-hidden />
                <span className="sr-only @md:not-sr-only">{labels.dismiss}</span>
              </Button>
            )}
          </header>
          <div className={cn('grid', shown?.image && '@3xl:grid-cols-[1fr_1.1fr]')}>
            <Accordion
              type="single"
              collapsible
              value={open}
              onValueChange={setOpen}
              className="px-3 py-2 @md:px-5"
            >
              {tasks.map((task, i) => {
                const isDone = done.includes(task.id)
                const Icon = task.icon
                return (
                  <AccordionItem key={task.id} value={task.id} data-done={isDone || undefined}>
                    <AccordionTrigger className="items-center px-2 hover:no-underline">
                      <span className="flex min-w-0 flex-1 items-center gap-3">
                        <span
                          aria-hidden
                          className={cn(
                            'flex size-8 shrink-0 items-center justify-center rounded-full border font-semibold text-xs tabular-nums transition-colors duration-(--duration-normal,200ms) motion-reduce:transition-none [&_svg]:size-4',
                            isDone
                              ? 'border-primary bg-primary text-primary-foreground'
                              : 'bg-background text-muted-foreground',
                          )}
                        >
                          {isDone ? <CheckIcon strokeWidth={3} /> : Icon ? <Icon /> : i + 1}
                        </span>
                        <span
                          className={cn(
                            'min-w-0 flex-1 truncate text-sm',
                            isDone && 'text-muted-foreground line-through',
                          )}
                        >
                          {isDone && <span className="sr-only">{labels.taskDone} </span>}
                          {task.title}
                        </span>
                        {task.minutes !== undefined && !isDone && (
                          <span className="shrink-0 font-normal text-muted-foreground text-xs tabular-nums">
                            {labels.duration(task.minutes)}
                          </span>
                        )}
                      </span>
                    </AccordionTrigger>
                    <AccordionContent className="flex flex-col gap-3 ps-13 pe-2">
                      {task.description && (
                        <p className="text-muted-foreground">{task.description}</p>
                      )}
                      {task.image && (
                        <img
                          src={task.image.src}
                          alt={task.image.alt}
                          className="aspect-video w-full rounded-xl border object-cover @3xl:hidden"
                        />
                      )}
                      <div>
                        {isDone ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDone(done.filter((d) => d !== task.id))}
                          >
                            {labels.undo}
                          </Button>
                        ) : (
                          <Button size="sm" loading={busy === task.id} onClick={() => act(task)}>
                            {task.action}
                          </Button>
                        )}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                )
              })}
            </Accordion>
            {shown?.image && (
              <div className="hidden border-s bg-muted/30 p-6 @3xl:block">
                <figure key={shown.id} className="sticky top-6 flex flex-col gap-3">
                  <img
                    src={shown.image.src}
                    alt={shown.image.alt}
                    className="fade-in-0 zoom-in-95 aspect-[4/3] w-full animate-in rounded-2xl border object-cover shadow-sm duration-(--duration-slow,300ms) motion-reduce:animate-none"
                  />
                  <figcaption className="text-muted-foreground text-sm">{shown.title}</figcaption>
                </figure>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export { Onboarding02 }
