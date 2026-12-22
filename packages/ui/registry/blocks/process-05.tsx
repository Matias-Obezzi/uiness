'use client'

import { DatabaseZapIcon, RadioTowerIcon, ShieldCheckIcon, SparklesIcon } from 'lucide-react'
import * as React from 'react'
import { AnimatedBeam } from '@/components/ui/animated-beam'
import { cn } from '@/lib/utils'

export interface PipelineStage {
  title: string
  /** A few words under the title on the node. */
  caption?: string
  /** The longer explanation shown when the stage is picked. */
  description?: React.ReactNode
  icon?: React.ReactNode
  /** What the data looks like at this stage, shown beside the explanation. */
  sample?: React.ReactNode
}

export interface Process05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line above the heading. `null` hides it. */
  eyebrow?: React.ReactNode
  title?: React.ReactNode
  description?: React.ReactNode
  /** Three to five stages, in the order data flows through them. */
  stages?: PipelineStage[]
  /** Index of the stage picked at first. Default 0. */
  defaultStage?: number
  /** The line above the picked stage's title. */
  stageLabel?: (index: number, count: number) => string
}

const code = (text: string) => (
  <pre className="overflow-x-auto rounded-xl border bg-background p-4 font-mono text-xs leading-relaxed">
    <code>{text}</code>
  </pre>
)

const defaultStages: PipelineStage[] = [
  {
    title: 'Collect',
    caption: 'SDKs and webhooks',
    description:
      'Events arrive from your app, your backend and tools like Stripe, as they happen. Nothing is sampled.',
    icon: <RadioTowerIcon />,
    sample: code(`{
  "event": "checkout",
  "user": "u_81f2",
  "amt": "49.00",
  "ts": 1767052800
}`),
  },
  {
    title: 'Validate',
    caption: 'Schema and privacy',
    description:
      'Each event is checked against your schema. Bad ones are held for review and personal data is masked.',
    icon: <ShieldCheckIcon />,
    sample: code(`{
  "event": "checkout",
  "user": "u_81f2",
  "amount": 49.0,     // was a string
  "time": "2026-12-30T00:00Z"
}  ✓ schema v4`),
  },
  {
    title: 'Enrich',
    caption: 'Context added',
    description:
      'We join what you already know: the plan, the country, the campaign that brought them in.',
    icon: <SparklesIcon />,
    sample: code(`{
  "event": "checkout",
  "user": "u_81f2",
  "amount": 49.0,
  "plan": "team",
  "country": "AR",
  "campaign": "winter-26"
}`),
  },
  {
    title: 'Deliver',
    caption: 'Warehouse and tools',
    description:
      'Clean rows land in your warehouse in seconds, and the same event reaches your CRM and ad tools.',
    icon: <DatabaseZapIcon />,
    sample: code(`→ snowflake.events     1 row   120 ms
→ hubspot.contact     updated  310 ms
→ meta.conversions    sent     240 ms`),
  },
]

/**
 * A pipeline diagram for "how it works": the stages data passes through sit in a row joined
 * by beams of light that run in the direction it flows. Pointing at, focusing or pressing a
 * stage explains it underneath with a sample of the data at that point, and lights the beams
 * up to it. Narrow, the stages stack and the beams run down. With reduced motion the beams are
 * still lines.
 */
function Process05({
  eyebrow = 'Under the hood',
  title = 'Every event, cleaned and delivered in seconds',
  description = 'Point at a stage to see what happens to a single checkout event on its way through.',
  stages = defaultStages,
  defaultStage = 0,
  stageLabel = (index, count) => `Stage ${index + 1} of ${count}`,
  className,
  ...props
}: Process05Props) {
  const headingId = React.useId()
  const panelId = React.useId()
  const [picked, setPicked] = React.useState(defaultStage)
  const stage = React.useRef<HTMLDivElement>(null)
  const nodes = React.useMemo(
    () => Array.from({ length: stages.length }, () => React.createRef<HTMLButtonElement>()),
    [stages.length],
  )
  const current = stages[picked] ?? stages[0]

  return (
    <section
      data-slot="block-process-05"
      aria-labelledby={headingId}
      className={cn('@container relative w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-16 @3xl:py-24">
        <div className="mx-auto max-w-2xl @3xl:text-center">
          {eyebrow && <p className="mb-3 text-eyebrow text-primary uppercase">{eyebrow}</p>}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}
        </div>

        <div ref={stage} className="relative mt-12 @3xl:mt-16">
          {nodes.slice(1).map((to, i) => (
            <AnimatedBeam
              key={stages[i + 1]?.title}
              containerRef={stage}
              fromRef={nodes[i] ?? to}
              toRef={to}
              duration={2}
              delay={i * 0.5}
              color={i < picked ? 'var(--primary)' : 'var(--muted-foreground)'}
              className={cn('transition-opacity duration-300', i >= picked && 'opacity-50')}
            />
          ))}
          <ol className="flex flex-col gap-10 @3xl:flex-row @3xl:gap-14">
            {stages.map((item, i) => (
              <li key={item.title} className="flex @3xl:flex-1">
                <button
                  ref={nodes[i]}
                  type="button"
                  data-slot="process-05-node"
                  data-state={i < picked ? 'done' : i === picked ? 'active' : 'upcoming'}
                  aria-pressed={i === picked}
                  aria-controls={panelId}
                  onClick={() => setPicked(i)}
                  onFocus={() => setPicked(i)}
                  onPointerEnter={() => setPicked(i)}
                  className="group/node relative z-10 flex w-full items-center gap-4 rounded-2xl border bg-card p-4 text-left shadow-xs outline-none transition-[border-color,box-shadow,translate] duration-300 hover:border-primary/50 focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-reduce:transition-none data-[state=active]:-translate-y-1 data-[state=active]:border-primary data-[state=active]:shadow-lg @3xl:flex-col @3xl:p-5 @3xl:text-center"
                >
                  <span
                    aria-hidden
                    className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground transition-colors duration-300 group-data-[state=active]/node:bg-primary group-data-[state=done]/node:bg-primary/15 group-data-[state=active]/node:text-primary-foreground group-data-[state=done]/node:text-primary [&_svg]:size-5"
                  >
                    {item.icon ?? i + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold">{item.title}</span>
                    {item.caption && (
                      <span className="block text-muted-foreground text-sm">{item.caption}</span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>

        {current && (
          <div
            id={panelId}
            data-slot="process-05-panel"
            className="mt-10 grid gap-6 rounded-3xl border bg-muted/30 p-6 @3xl:grid-cols-2 @3xl:items-center @3xl:p-8"
          >
            <div aria-live="polite">
              <p className="text-muted-foreground text-sm">{stageLabel(picked, stages.length)}</p>
              <h3 className="mt-1 font-semibold text-2xl tracking-tight">{current.title}</h3>
              {current.description && (
                <div className="mt-2 text-pretty text-muted-foreground">{current.description}</div>
              )}
            </div>
            {current.sample && <div className="min-w-0">{current.sample}</div>}
          </div>
        )}
      </div>
    </section>
  )
}

export { Process05 }
