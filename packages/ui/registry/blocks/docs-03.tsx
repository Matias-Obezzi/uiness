'use client'

import { CheckIcon, PartyPopperIcon } from 'lucide-react'
import * as React from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { CodeBlock } from '@/components/ui/code-block'
import { CopyButton } from '@/components/ui/copy-button'
import { Progress } from '@/components/ui/progress'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { cn } from '@/lib/utils'

export interface QuickstartFramework {
  id: string
  name: string
}

export interface QuickstartStep {
  id: string
  title: string
  description?: React.ReactNode
  /** One snippet for all, or one per framework id. A framework without one shows the first. */
  code?: string | Record<string, string>
  /** `bash` shows the code as a command line to copy; anything else as a code block. */
  language?: string
  filename?: string | Record<string, string>
}

export interface Docs03Labels {
  framework: string
  /** `{done}` and `{total}` are replaced. */
  progress: string
  markDone: string
  done: string
  complete: string
  completeDescription: string
}

export interface Docs03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  description?: React.ReactNode | null
  frameworks?: QuickstartFramework[]
  steps?: QuickstartStep[]
  /**
   * Remembers the framework and the steps marked done in localStorage under this name, so a
   * reader who comes back picks up where they left. `null` forgets on reload.
   */
  storageKey?: string | null
  /** Called when the last step is marked done. */
  onComplete?: () => void
  labels?: Partial<Docs03Labels>
}

const defaultLabels: Docs03Labels = {
  framework: 'Framework',
  progress: '{done} of {total} done',
  markDone: 'Mark as done',
  done: 'Done',
  complete: 'You are all set',
  completeDescription: 'Your app is talking to the API. Next, add webhooks to hear about changes.',
}

const defaultFrameworks: QuickstartFramework[] = [
  { id: 'next', name: 'Next.js' },
  { id: 'vite', name: 'Vite' },
  { id: 'remix', name: 'Remix' },
  { id: 'astro', name: 'Astro' },
]

const defaultSteps: QuickstartStep[] = [
  {
    id: 'create',
    title: 'Create an app',
    description: 'Start from a fresh project, or skip this step and use the one you have.',
    language: 'bash',
    code: {
      next: 'npx create-next-app@latest my-app',
      vite: 'npm create vite@latest my-app -- --template react-ts',
      remix: 'npx create-remix@latest my-app',
      astro: 'npm create astro@latest my-app',
    },
  },
  {
    id: 'install',
    title: 'Install the SDK',
    description: 'One package, with types included.',
    language: 'bash',
    code: 'npm install @acme/sdk',
  },
  {
    id: 'key',
    title: 'Add your key',
    description: 'Copy a test key from Settings, then API keys, into your environment file.',
    language: 'bash',
    filename: { next: '.env.local', vite: '.env', remix: '.env', astro: '.env' },
    code: {
      next: 'echo "ACME_KEY=sk_test_…" >> .env.local',
      vite: 'echo "VITE_ACME_KEY=sk_test_…" >> .env',
      remix: 'echo "ACME_KEY=sk_test_…" >> .env',
      astro: 'echo "ACME_KEY=sk_test_…" >> .env',
    },
  },
  {
    id: 'request',
    title: 'Make your first request',
    description: 'Create a client once and call it wherever you need data.',
    language: 'tsx',
    filename: {
      next: 'app/page.tsx',
      vite: 'src/App.tsx',
      remix: 'app/routes/_index.tsx',
      astro: 'src/pages/index.astro',
    },
    code: {
      next: "import { Acme } from '@acme/sdk'\n\nconst acme = new Acme(process.env.ACME_KEY)\n\nexport default async function Page() {\n  const projects = await acme.projects.list()\n  return <pre>{JSON.stringify(projects, null, 2)}</pre>\n}",
      vite: "import { Acme } from '@acme/sdk'\nimport { useEffect, useState } from 'react'\n\nconst acme = new Acme(import.meta.env.VITE_ACME_KEY)\n\nexport default function App() {\n  const [projects, setProjects] = useState([])\n  useEffect(() => {\n    acme.projects.list().then(setProjects)\n  }, [])\n  return <pre>{JSON.stringify(projects, null, 2)}</pre>\n}",
      remix:
        "import { Acme } from '@acme/sdk'\nimport { useLoaderData } from '@remix-run/react'\n\nconst acme = new Acme(process.env.ACME_KEY)\n\nexport const loader = () => acme.projects.list()\n\nexport default function Index() {\n  return <pre>{JSON.stringify(useLoaderData(), null, 2)}</pre>\n}",
      astro:
        "---\nimport { Acme } from '@acme/sdk'\n\nconst acme = new Acme(import.meta.env.ACME_KEY)\nconst projects = await acme.projects.list()\n---\n\n<pre>{JSON.stringify(projects, null, 2)}</pre>",
    },
  },
  {
    id: 'run',
    title: 'Run it',
    description: 'Start the dev server and open the page. You should see your projects.',
    language: 'bash',
    code: 'npm run dev',
  },
]

interface Saved {
  framework?: string
  done?: string[]
}

function readSaved(key: string | null): Saved {
  if (!key) return {}
  try {
    return JSON.parse(window.localStorage.getItem(key) ?? '{}') as Saved
  } catch {
    return {}
  }
}

function writeSaved(key: string | null, saved: Saved) {
  if (!key) return
  try {
    window.localStorage.setItem(key, JSON.stringify(saved))
  } catch {
    // Without storage the checklist starts over on the next visit, which is fine.
  }
}

const pick = (value: string | Record<string, string> | undefined, framework: string) =>
  typeof value === 'object' ? (value[framework] ?? Object.values(value)[0]) : value

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))

/**
 * A quickstart: a framework picker that swaps every snippet, numbered steps with commands to
 * copy and code to paste, and a checklist with a progress bar that is remembered between
 * visits. The steps run down one column at any width; the header stacks when narrow.
 */
function Docs03({
  eyebrow = 'Quickstart',
  title = 'Get started in five minutes',
  description = 'Pick your framework and follow the steps. Your progress is saved as you go.',
  frameworks = defaultFrameworks,
  steps = defaultSteps,
  storageKey = 'docs-03',
  onComplete,
  labels: labelsProp,
  className,
  ...props
}: Docs03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const [framework, setFramework] = React.useState(frameworks[0]?.id ?? '')
  const [done, setDone] = React.useState<Set<string>>(() => new Set())

  // Read after mount so the server and the first client render agree.
  React.useLayoutEffect(() => {
    const saved = readSaved(storageKey)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads storage before paint, see above
    if (saved.framework) setFramework(saved.framework)
    if (saved.done) setDone(new Set(saved.done))
  }, [storageKey])

  const count = steps.filter((s) => done.has(s.id)).length
  const complete = steps.length > 0 && count === steps.length

  const chooseFramework = (next: string) => {
    setFramework(next)
    writeSaved(storageKey, { framework: next, done: [...done] })
  }
  const mark = (step: string, on: boolean) => {
    const next = new Set(done)
    if (on) next.add(step)
    else next.delete(step)
    setDone(next)
    writeSaved(storageKey, { framework, done: [...next] })
    if (on && steps.every((s) => next.has(s.id))) onComplete?.()
  }

  return (
    <section
      data-slot="block-docs-03"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-3xl px-6 py-12">
        <header>
          {eyebrow != null && <p className="mb-2 font-medium text-primary text-sm">{eyebrow}</p>}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description != null && (
            <p className="mt-3 text-pretty text-lead text-muted-foreground">{description}</p>
          )}
          <div className="mt-8 flex flex-col gap-4 @xl:flex-row @xl:items-end @xl:justify-between">
            <div className="min-w-0">
              <p id={`${headingId}-fw`} className="mb-1.5 font-medium text-sm">
                {labels.framework}
              </p>
              <SegmentedControl
                aria-labelledby={`${headingId}-fw`}
                value={framework}
                onValueChange={chooseFramework}
                className="max-w-full overflow-x-auto"
              >
                {frameworks.map((f) => (
                  <SegmentedControlItem key={f.id} value={f.id}>
                    {f.name}
                  </SegmentedControlItem>
                ))}
              </SegmentedControl>
            </div>
            <div className="w-full @xl:w-48">
              <p className="mb-1.5 text-right text-muted-foreground text-sm tabular-nums">
                {fill(labels.progress, { done: count, total: steps.length })}
              </p>
              <Progress
                value={steps.length ? (count / steps.length) * 100 : 0}
                aria-label={fill(labels.progress, { done: count, total: steps.length })}
              />
            </div>
          </div>
        </header>

        <ol className="mt-10">
          {steps.map((step, i) => {
            const on = done.has(step.id)
            const code = pick(step.code, framework)
            const filename = pick(step.filename, framework)
            const checkId = `${headingId}-${step.id}`
            return (
              <li key={step.id} className="relative flex gap-4 pb-10 last:pb-0">
                {i < steps.length - 1 && (
                  <span
                    aria-hidden
                    className={cn(
                      'absolute top-9 bottom-1 left-[15px] w-0.5 rounded-full transition-colors duration-(--duration-normal,200ms)',
                      on ? 'bg-primary' : 'bg-border',
                    )}
                  />
                )}
                <span
                  aria-hidden
                  className={cn(
                    'relative flex size-8 shrink-0 items-center justify-center rounded-full border-2 font-semibold text-sm tabular-nums transition-colors duration-(--duration-normal,200ms)',
                    on
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'bg-background text-muted-foreground',
                  )}
                >
                  {on ? <CheckIcon className="size-4" /> : i + 1}
                </span>
                <div className="min-w-0 flex-1 pt-0.5">
                  <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                    <h3 className={cn('font-semibold text-lg', on && 'text-muted-foreground')}>
                      <span className="sr-only">{i + 1}. </span>
                      {step.title}
                    </h3>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id={checkId}
                        checked={on}
                        onCheckedChange={(value) => mark(step.id, value === true)}
                      />
                      <label htmlFor={checkId} className="text-muted-foreground text-sm">
                        {on ? labels.done : labels.markDone}
                      </label>
                    </div>
                  </div>
                  {step.description && (
                    <p className="mt-1 text-pretty text-muted-foreground">{step.description}</p>
                  )}
                  {code &&
                    (step.language === 'bash' ? (
                      <div className="mt-3 flex items-center gap-2 rounded-lg border bg-muted/30 py-1 pr-1 pl-3">
                        <code className="min-w-0 flex-1 overflow-x-auto whitespace-pre py-1.5 font-mono text-[13px]">
                          <span aria-hidden className="mr-2 select-none text-muted-foreground">
                            $
                          </span>
                          {code}
                        </code>
                        <CopyButton value={code} size="sm" className="size-8" />
                      </div>
                    ) : (
                      <CodeBlock
                        code={code}
                        filename={filename}
                        language={step.language}
                        lineNumbers={false}
                        className="mt-3"
                      />
                    ))}
                </div>
              </li>
            )
          })}
        </ol>

        <div role="status">
          {complete && (
            <div className="mt-10 flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4 duration-(--duration-slow,300ms) animate-in fade-in-0 slide-in-from-bottom-2 motion-reduce:animate-none">
              <PartyPopperIcon aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
              <div>
                <p className="font-semibold">{labels.complete}</p>
                <p className="mt-1 text-muted-foreground text-sm">{labels.completeDescription}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export { Docs03 }
