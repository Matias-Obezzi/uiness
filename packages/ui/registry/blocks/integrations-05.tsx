'use client'

import { CheckIcon } from 'lucide-react'
import * as React from 'react'
import { AnimatedList } from '@/components/ui/animated-list'
import { Button } from '@/components/ui/button'
import { CodeBlock } from '@/components/ui/code-block'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

export interface CodeSample {
  /** The tab, like `cURL` or `Node`. */
  label: string
  code: string
  language?: string
  filename?: string
  /** Highlighted HTML of the same code, as `CodeBlock` takes it. Only pass HTML you trust. */
  html?: string
}

export interface WebhookEvent {
  /** Like `task.created`. */
  type: string
  /** HTTP status your endpoint answered with. Default 200; 400 and up show as failed. */
  status?: number
  /** How long the delivery took, in milliseconds. */
  ms?: number
}

export interface Integrations05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line above the heading. `null` hides it. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  description?: React.ReactNode | null
  /** Short claims under the description, one check each. An empty list hides them. */
  points?: string[]
  /** Buttons under the points; the first one is filled. An empty list hides them. */
  actions?: { label: string; href: string }[]
  /** The code, one tab each. */
  samples?: CodeSample[]
  /** The deliveries that keep arriving in the log, over and over. An empty list hides it. */
  events?: WebhookEvent[]
  labels?: { samples?: string; events?: string; live?: string }
}

const defaultSamples: CodeSample[] = [
  {
    label: 'cURL',
    language: 'bash',
    code: `curl https://api.lumen.dev/v1/webhooks \\
  -H "Authorization: Bearer $LUMEN_KEY" \\
  -d url=https://example.com/hooks \\
  -d events=task.created,task.done`,
  },
  {
    label: 'Node',
    language: 'ts',
    filename: 'subscribe.ts',
    code: `import { Lumen } from '@lumen/sdk'

const lumen = new Lumen(process.env.LUMEN_KEY)

await lumen.webhooks.create({
  url: 'https://example.com/hooks',
  events: ['task.created', 'task.done'],
})`,
  },
  {
    label: 'Python',
    language: 'py',
    filename: 'subscribe.py',
    code: `from lumen import Lumen

lumen = Lumen(os.environ["LUMEN_KEY"])

lumen.webhooks.create(
    url="https://example.com/hooks",
    events=["task.created", "task.done"],
)`,
  },
]

const defaultEvents: WebhookEvent[] = [
  { type: 'task.created', ms: 84 },
  { type: 'comment.added', ms: 61 },
  { type: 'task.done', ms: 92 },
  { type: 'project.updated', status: 503, ms: 1204 },
  { type: 'member.joined', ms: 73 },
  { type: 'task.assigned', ms: 58 },
]

/**
 * A section for developers: the pitch and links on one side, and on the other the code to
 * subscribe in a few languages over a live log of webhook deliveries that keeps arriving, each
 * with its status and time. The log stands still with reduced motion.
 */
function Integrations05({
  eyebrow = 'For developers',
  title = 'An API that stays out of your way',
  description = 'Everything in the app is in the API. Subscribe to events with one call and get them in milliseconds, signed and retried.',
  points = ['REST and typed SDKs', 'Signed webhook payloads', 'Retries with backoff for 72 hours'],
  actions = [
    { label: 'Read the docs', href: '#' },
    { label: 'Get an API key', href: '#' },
  ],
  samples = defaultSamples,
  events = defaultEvents,
  labels: labelsProp,
  className,
  ...props
}: Integrations05Props) {
  const labels = {
    samples: 'Code samples',
    events: 'Webhook deliveries',
    live: 'Live',
    ...labelsProp,
  }
  const headingId = React.useId()

  return (
    <section
      data-slot="block-integrations-05"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 @md:px-6 @4xl:grid-cols-[1fr_1.15fr] @4xl:gap-16 @3xl:py-24">
        <div className="max-w-xl">
          {eyebrow != null && (
            <p className="mb-3 font-mono text-eyebrow text-muted-foreground uppercase">{eyebrow}</p>
          )}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description != null && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}
          {points.length > 0 && (
            <ul className="mt-6 space-y-2 text-sm">
              {points.map((point) => (
                <li key={point} className="flex items-start gap-2.5">
                  <CheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
                  {point}
                </li>
              ))}
            </ul>
          )}
          {actions.length > 0 && (
            <div className="mt-8 flex flex-wrap gap-3">
              {actions.map((action, i) => (
                <Button
                  key={action.href + action.label}
                  asChild
                  variant={i === 0 ? 'default' : 'outline'}
                >
                  <a href={action.href}>{action.label}</a>
                </Button>
              ))}
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          {samples.length > 0 && (
            <Tabs defaultValue="0" className="min-w-0 gap-3">
              <TabsList aria-label={labels.samples}>
                {samples.map((sample, i) => (
                  <TabsTrigger key={sample.label} value={String(i)} className="px-3">
                    {sample.label}
                  </TabsTrigger>
                ))}
              </TabsList>
              {samples.map((sample, i) => (
                <TabsContent key={sample.label} value={String(i)} className="min-w-0">
                  <CodeBlock
                    code={sample.code}
                    html={sample.html}
                    language={sample.language}
                    filename={sample.filename}
                    wrapToggle={false}
                    className="bg-card"
                  />
                </TabsContent>
              ))}
            </Tabs>
          )}

          {events.length > 0 && (
            <div className="rounded-lg border bg-card text-card-foreground">
              <div className="flex min-h-10 items-center justify-between gap-3 border-b px-4">
                <h3 className="font-mono text-muted-foreground text-xs">{labels.events}</h3>
                <span className="inline-flex items-center gap-1.5 text-muted-foreground text-xs">
                  <span aria-hidden className="relative flex size-2">
                    <span className="absolute inset-0 animate-ping rounded-full bg-primary/60 motion-reduce:hidden" />
                    <span className="relative size-2 rounded-full bg-primary" />
                  </span>
                  {labels.live}
                </span>
              </div>
              {/* Five rows tall from the start, so the page does not grow as the log fills. */}
              <AnimatedList
                aria-label={labels.events}
                loop
                max={5}
                delay={1400}
                className="h-[calc(5*2.25rem+4*0.25rem+1.5rem)] gap-1 overflow-hidden p-3"
              >
                {events.map((event, i) => {
                  const status = event.status ?? 200
                  const failed = status >= 400
                  return (
                    <div
                      // biome-ignore lint/suspicious/noArrayIndexKey: the same event type can come twice
                      key={i}
                      data-failed={failed ? '' : undefined}
                      className="flex h-9 items-center gap-3 rounded-md px-2 font-mono text-xs"
                    >
                      <span
                        aria-hidden
                        className={cn(
                          'size-1.5 shrink-0 rounded-full',
                          failed ? 'bg-destructive' : 'bg-primary',
                        )}
                      />
                      <span className="min-w-0 flex-1 truncate">{event.type}</span>
                      <span
                        className={cn(
                          'tabular-nums',
                          failed ? 'text-destructive' : 'text-muted-foreground',
                        )}
                      >
                        {status}
                      </span>
                      {event.ms != null && (
                        <span className="w-14 text-right text-muted-foreground tabular-nums">
                          {event.ms} ms
                        </span>
                      )}
                    </div>
                  )
                })}
              </AnimatedList>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export { Integrations05 }
