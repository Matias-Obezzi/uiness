'use client'

import { ArrowRightIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { CodeBlock } from '@/components/ui/code-block'
import { CopyButton } from '@/components/ui/copy-button'
import { type LogLine, LogViewer } from '@/components/ui/log-viewer'
import { Terminal, TerminalLine, TerminalSpinner, TerminalTyping } from '@/components/ui/terminal'
import { cn } from '@/lib/utils'
// Blocks install next to each other in the components folder, so a relative path resolves in
// the registry and in a project alike.
import { Footer01 } from './footer-01'
import { Stats01 } from './stats-01'

export interface TemplateDevtoolProps extends Omit<React.ComponentProps<'div'>, 'title'> {
  /** The tool's name, set as the wordmark and in the copy around the commands. */
  brand?: string
  /** The headline: what the tool does, in plain words. */
  title?: React.ReactNode
  /** One or two sentences under the headline. */
  description?: React.ReactNode
  /** The command shown with a copy button in the hero and at the end. */
  command?: string
  /** Where every docs link goes. */
  docsHref?: string
}

const t0 = Date.UTC(2026, 2, 14, 9, 41, 7)
const at = (ms: number) => t0 + ms

// Run 31 of 50: the coupon test reads a cart the test before it left behind.
const failingRun: LogLine[] = [
  { level: 'info', time: at(0), message: 'run 31/50 · seed 8812 · order shuffled · clock +0ms' },
  { level: 'debug', time: at(12), message: 'checkout.spec.ts › removes last item: start' },
  { level: 'debug', time: at(48), message: 'cart.store: write cart:42 { items: [] }' },
  { level: 'info', time: at(51), message: 'checkout.spec.ts › removes last item: passed (39ms)' },
  { level: 'debug', time: at(53), message: 'checkout.spec.ts › applies coupon once: start' },
  { level: 'warn', time: at(55), message: 'cart.store: read cart:42 from cache, not from fixture' },
  { level: 'debug', time: at(61), message: 'coupon.apply SPRING10 → cart:42' },
  {
    level: 'error',
    time: at(64),
    message: 'expected total 45.00, received 0.00 (coupon applied to an empty cart)',
  },
  { level: 'error', time: at(64), message: '  at checkout.spec.ts:41:23' },
  {
    level: 'info',
    time: at(70),
    message: 'cause: shared state · cart:42 written by "removes last item"',
  },
  { level: 'info', time: at(71), message: 'replay: shake replay 31' },
]

const steps = [
  {
    title: 'Run it fifty times',
    body: 'shake wraps the test command you already have. Vitest, Jest, pytest and go test work without a config file.',
  },
  {
    title: 'Change what should not matter',
    body: 'Each run gets a new test order, a new random seed and a skewed clock. All three are recorded, so any run can be replayed.',
  },
  {
    title: 'Sort the failures by cause',
    body: 'A test that fails in some runs and passes in others is flaky. shake groups its failures: shared state, time, network or load.',
  },
  {
    title: 'Hand you the run that failed',
    body: 'For each flaky test you get the log of a failing run, the line where it went wrong and one command to replay it.',
  },
]

/** A shell command on one line with its copy button, the thing a reader of this page wants. */
function Command({ value, className }: { value: string; className?: string }) {
  return (
    <div
      className={cn(
        'flex h-10 w-fit min-w-0 max-w-full items-center gap-1 rounded-lg border bg-muted/50 pr-1 pl-3 font-mono text-sm',
        className,
      )}
    >
      <span aria-hidden className="select-none text-muted-foreground">
        $
      </span>
      <code className="min-w-0 truncate">{value}</code>
      <CopyButton value={value} label="Copy command" variant="ghost" size="icon" />
    </div>
  )
}

/**
 * A landing page for a command line tool that leads with the tool working instead of a slogan:
 * a terminal running it, figures with the place they come from, how a run works as a numbered
 * list, the one view only this product has (the log of a failing run), and the install command
 * with a docs link at the end. No logo wall and no newsletter: nothing here asks for trust it
 * has not shown.
 */
function TemplateDevtool({
  brand = 'shake',
  title = 'Find the flaky test, and the line that makes it flaky.',
  description = 'shake reruns your suite with a new order, seed and clock each time, then shows you the one run that failed and why.',
  command = 'npx shake run --runs 50',
  docsHref = '#docs',
  className,
  ...props
}: TemplateDevtoolProps) {
  const headingId = React.useId()
  return (
    <div
      data-slot="block-template-devtool"
      className={cn('@container w-full bg-background text-foreground', className)}
      {...props}
    >
      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-x-5 px-6">
          <a
            href="/"
            className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] rounded-sm font-mono font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            {brand}
          </a>
          <nav aria-label="Main" className="ml-auto">
            <ul className="flex items-center gap-x-4 text-muted-foreground text-sm @md:gap-x-6">
              {[
                ['Docs', docsHref],
                ['Benchmarks', '#benchmarks'],
                ['Changelog', '#changelog'],
                ['GitHub', '#github'],
              ].map(([label, href]) => (
                <li key={label} className={cn(label === 'Changelog' && 'hidden @md:block')}>
                  <a
                    href={href}
                    className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] rounded-sm outline-none transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <main>
        <section aria-labelledby={headingId} className="border-b">
          <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-10 px-6 py-14 @4xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] @4xl:items-center @4xl:py-20">
            <div>
              <p className="font-mono text-muted-foreground text-sm">v0.9 · MIT · Node 20+</p>
              <h1 id={headingId} className="mt-4 text-balance text-title @2xl:text-display">
                {title}
              </h1>
              <p className="mt-5 max-w-xl text-pretty text-lead text-muted-foreground">
                {description}
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Command value={command} />
                <Button asChild size="lg">
                  <a href={docsHref}>
                    Read the docs
                    <ArrowRightIcon />
                  </a>
                </Button>
              </div>
            </div>
            <Terminal title={`~/shop · ${brand}`} className="min-w-0">
              <TerminalTyping>{command}</TerminalTyping>
              <TerminalSpinner duration={1600} done="Ran 412 tests × 50 in 3m 12s">
                Running 412 tests × 50, shuffled
              </TerminalSpinner>
              <TerminalLine className="text-muted-foreground">409 stable</TerminalLine>
              <TerminalLine>3 flaky</TerminalLine>
              <TerminalLine className="pl-4">
                applies coupon once · 7/50 failed · shared state
              </TerminalLine>
              <TerminalLine className="pl-4">
                expires after 30 min · 2/50 failed · clock
              </TerminalLine>
              <TerminalLine className="pl-4">retries on 503 · 1/50 failed · timing</TerminalLine>
              <TerminalLine className="text-muted-foreground">
                Next: {brand} show checkout.spec.ts:41
              </TerminalLine>
            </Terminal>
          </div>
        </section>

        <Stats01
          id="benchmarks"
          className="border-b"
          title="What it found in other people’s suites"
          description="Source: shake-bench, March 2026. Twelve open-source repositories, fifty runs each, on an 8-core runner. Commands and raw output are in the repository."
          stats={[
            {
              value: 37,
              label: 'Flaky tests found',
              caption: 'across 12 repositories, 9 already reported by their maintainers',
            },
            {
              value: 62,
              suffix: '%',
              label: 'Shared state',
              caption: 'of them failed because an earlier test left data behind',
            },
            {
              value: 92,
              suffix: '%',
              label: 'Replayed',
              caption: 'failed again on the first replay of the recorded seed',
            },
            {
              value: 6.4,
              decimals: 1,
              suffix: ' min',
              label: 'Median time',
              caption: 'for 50 runs of a suite of about 400 tests',
            },
          ]}
        />

        <section aria-labelledby={`${headingId}-how`} className="border-b">
          <div className="mx-auto max-w-6xl px-6 py-16 @3xl:py-24">
            <h2 id={`${headingId}-how`} className="max-w-2xl text-balance text-title">
              How a run works
            </h2>
            <ol className="mt-10 grid grid-cols-[minmax(0,1fr)] border-t @2xl:grid-cols-2 @5xl:grid-cols-4">
              {steps.map((step, i) => (
                <li
                  key={step.title}
                  className="border-b py-6 @2xl:odd:pr-8 @5xl:border-b-0 @5xl:pr-8 @5xl:not-first:border-l @5xl:not-first:pl-6"
                >
                  <span className="font-mono text-muted-foreground text-sm tabular-nums">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <h3 className="mt-3 font-semibold text-subheading">{step.title}</h3>
                  <p className="mt-2 text-pretty text-muted-foreground">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section aria-labelledby={`${headingId}-run`} className="border-b">
          <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-10 px-6 py-16 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] @3xl:py-24">
            <div>
              <h2 id={`${headingId}-run`} className="text-balance text-title">
                The run that failed, line by line
              </h2>
              <p className="mt-4 text-pretty text-muted-foreground">
                Run 31 of 50, seed 8812.{' '}
                <code className="font-mono text-sm">applies coupon once</code> read a cart that{' '}
                <code className="font-mono text-sm">removes last item</code> had emptied just before
                it. In the other 43 runs the order was different and it passed.
              </p>
              <p className="mt-4 text-pretty text-muted-foreground">
                Filter by level, search the log, and replay this exact run on your machine:
              </p>
              <Command value={`${brand} replay 31`} className="mt-4" />
            </div>
            <LogViewer lines={failingRun} className="h-96" />
          </div>
        </section>

        <section aria-labelledby={`${headingId}-install`} id="install">
          <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-8 px-6 py-16 @4xl:grid-cols-2 @4xl:items-end @3xl:py-24">
            <div>
              <h2 id={`${headingId}-install`} className="text-balance text-title">
                Try it on your suite
              </h2>
              <p className="mt-4 max-w-md text-pretty text-muted-foreground">
                Needs Node 20 or later. It runs your tests the way your CI does and writes nothing
                outside <code className="font-mono text-sm">.shake/</code>.
              </p>
              <Button asChild size="lg" className="mt-6">
                <a href={docsHref}>
                  Read the docs
                  <ArrowRightIcon />
                </a>
              </Button>
            </div>
            <CodeBlock
              code={`npm install --save-dev shake-cli\n${command}`}
              filename="terminal"
              language="sh"
              lineNumbers={false}
            />
          </div>
        </section>
      </main>

      <Footer01
        brand={{ name: brand, legalName: `The ${brand} authors` }}
        description="MIT licensed. Built by three people who got tired of pressing re-run on CI."
        socials={[]}
        columns={[
          {
            title: 'Use it',
            links: [
              { label: 'Docs', href: docsHref },
              { label: 'Benchmarks', href: '#benchmarks' },
              { label: 'Changelog', href: '#changelog' },
            ],
          },
          {
            title: 'Project',
            links: [
              { label: 'Source', href: '#github' },
              { label: 'Issues', href: '#issues' },
              { label: 'License', href: '#license' },
            ],
          },
        ]}
        newsletter={null}
        watermark={false}
        legal={[]}
      />
    </div>
  )
}

export { TemplateDevtool }
