'use client'

import { ArrowLeftIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export interface NotFound04Route {
  label: string
  href: string
}

export interface NotFound04Labels {
  command: string
  output: string
  hint: string
  noSuchPage: (page: string) => string
  unknown: (command: string) => string
  searchUsage: string
  going: (href: string) => string
  help: Record<'ls' | 'cd' | 'search' | 'back' | 'clear', string>
}

export interface NotFound04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The address that was not found. Defaults to the current path. */
  path?: string
  /** The pages `ls` lists and `cd` can reach. */
  routes?: NotFound04Route[]
  title?: React.ReactNode
  description?: React.ReactNode
  /** The big figure, drawn in text. Hidden from screen readers; the heading says 404. */
  art?: string
  /** Who the prompt says you are. */
  user?: string
  /** Where `search` goes, with the query as `q`. */
  searchAction?: string
  /** Called with the query instead of navigating, for a search in the page. */
  onSearch?: (query: string) => void
  /** Called with the address `cd` resolves to. Default: the browser goes there. */
  onNavigate?: (href: string) => void
  home?: { label: string; href: string }
  labels?: Partial<NotFound04Labels>
}

const defaultLabels: NotFound04Labels = {
  command: 'Command',
  output: 'Terminal output',
  hint: 'Type help, or tap a command below.',
  noSuchPage: (page: string) => `cd: no such page: ${page}`,
  unknown: (command: string) => `command not found: ${command}. Try help.`,
  searchUsage: 'usage: search <words>',
  going: (href: string) => `opening ${href}…`,
  help: {
    ls: 'list the pages',
    cd: 'go to a page, cd ~ goes home',
    search: 'search the site',
    back: 'go back one page',
    clear: 'clear the screen',
  },
}

const defaultRoutes: NotFound04Route[] = [
  { label: 'Home', href: '/' },
  { label: 'Docs', href: '/docs' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'Blog', href: '/blog' },
  { label: 'Changelog', href: '/changelog' },
  { label: 'Support', href: '/support' },
]

const defaultArt = String.raw` _  _    ___  _  _
| || |  / _ \| || |
| || |_| | | | || |_
|__   _| | | |__   _|
   |_| | |_| |  | |
   |_|  \___/   |_|`

type Entry = { kind: 'in' | 'out' | 'err'; text: string } | { kind: 'help' } | { kind: 'ls' }

const usage: Record<keyof NotFound04Labels['help'], string> = {
  ls: 'ls',
  cd: 'cd <page>',
  search: 'search <words>',
  back: 'back',
  clear: 'clear',
}

const clean = (s: string) => s.toLowerCase().replace(/^\/+|\/+$/g, '')
const noSubscribe = () => () => {}

/**
 * A 404 for people who live in a shell: the figure in ASCII art beside a terminal that answers.
 * `ls` lists the pages as links, `cd docs` goes there, `search …` searches, `back` goes back,
 * and arrow up brings back the last command. The commands are buttons too, and the way home is
 * a plain link, so nobody has to type.
 */
function NotFound04({
  path: pathProp,
  routes = defaultRoutes,
  title = 'Page not found',
  description = 'The address leads nowhere. Ask the terminal, or head home.',
  art = defaultArt,
  user = 'guest',
  searchAction = '/search',
  onSearch,
  onNavigate,
  home = { label: 'Back to home', href: '/' },
  labels: labelsProp,
  className,
  ...props
}: NotFound04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const location = React.useSyncExternalStore(
    noSubscribe,
    () => window.location.pathname,
    () => '',
  )
  const path = pathProp ?? location
  const [log, setLog] = React.useState<Entry[]>([])
  const [value, setValue] = React.useState('')
  const past = React.useRef<string[]>([])
  const back = React.useRef(0)
  const input = React.useRef<HTMLInputElement>(null)
  const screen = React.useRef<HTMLDivElement>(null)

  // biome-ignore lint/correctness/useExhaustiveDependencies: each new line scrolls to the bottom
  React.useEffect(() => {
    screen.current?.scrollTo?.({ top: screen.current.scrollHeight })
  }, [log])

  const go = (href: string) =>
    onNavigate ? onNavigate(href) : window.location.assign(new URL(href, window.location.href))

  const run = (line: string) => {
    const text = line.trim()
    if (text) past.current.push(text)
    back.current = 0
    setValue('')
    const [name = '', ...rest] = text.split(/\s+/)
    const arg = rest.join(' ')
    const out: Entry[] = [{ kind: 'in', text }]

    switch (name.toLowerCase()) {
      case '':
        break
      case 'clear':
        setLog([])
        return
      case 'help':
        out.push({ kind: 'help' })
        break
      case 'ls':
        out.push({ kind: 'ls' })
        break
      case 'back':
        window.history.back()
        break
      case 'cd': {
        const target = clean(arg)
        const route = ['', '~', '..'].includes(target)
          ? { href: home.href }
          : routes.find((r) => clean(r.href) === target || r.label.toLowerCase() === target)
        if (route) {
          out.push({ kind: 'out', text: labels.going(route.href) })
          go(route.href)
        } else out.push({ kind: 'err', text: labels.noSuchPage(arg) })
        break
      }
      case 'search': {
        if (!arg) {
          out.push({ kind: 'err', text: labels.searchUsage })
          break
        }
        if (onSearch) onSearch(arg)
        else {
          const url = new URL(searchAction, window.location.href)
          url.searchParams.set('q', arg)
          window.location.assign(url)
        }
        break
      }
      default:
        out.push({ kind: 'err', text: labels.unknown(name) })
    }
    setLog((l) => [...l, ...out])
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return
    e.preventDefault()
    const list = past.current
    back.current = Math.max(0, Math.min(list.length, back.current + (e.key === 'ArrowUp' ? 1 : -1)))
    setValue(list[list.length - back.current] ?? '')
  }

  const prompt = (
    <span aria-hidden="true" className="shrink-0 select-none">
      <span className="text-emerald-400">{user}</span>
      <span className="text-zinc-500">:~$ </span>
    </span>
  )

  return (
    <section
      data-slot="block-not-found-04"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-5xl items-center gap-10 px-6 py-16 @3xl:grid-cols-[auto_1fr] @3xl:gap-14 @3xl:py-24">
        <div className="flex flex-col items-start">
          <pre
            aria-hidden="true"
            className="font-bold font-mono text-[clamp(0.75rem,3.4cqi,1.5rem)] text-primary leading-[1.15]"
          >
            {art}
          </pre>
          <h1 id={`${id}-title`} className="mt-6 font-mono text-2xl tracking-tight">
            <span className="sr-only">404. </span>
            {title}
          </h1>
          {description && (
            <p className="mt-3 max-w-xs text-pretty text-muted-foreground">{description}</p>
          )}
          <Button asChild variant="outline" className="mt-6">
            <a href={home.href}>
              <ArrowLeftIcon />
              {home.label}
            </a>
          </Button>
        </div>

        <div className="min-w-0 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 font-mono text-sm text-zinc-100 shadow-2xl">
          <div aria-hidden="true" className="flex gap-1.5 border-zinc-800 border-b px-4 py-3">
            <span className="size-3 rounded-full bg-zinc-700" />
            <span className="size-3 rounded-full bg-zinc-700" />
            <span className="size-3 rounded-full bg-zinc-700" />
          </div>
          <div ref={screen} className="h-72 overflow-y-auto p-4 leading-relaxed">
            {path && (
              <div className="break-all">
                {prompt}cd {path}
                <p className="text-red-400">{labels.noSuchPage(path)}</p>
              </div>
            )}
            <p className="text-zinc-400">{labels.hint}</p>
            <div role="log" aria-label={labels.output}>
              {log.map((entry, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: the log only grows, or empties
                <div key={i} className="break-all">
                  {entry.kind === 'in' && (
                    <p>
                      {prompt}
                      {entry.text}
                    </p>
                  )}
                  {entry.kind === 'out' && <p className="text-zinc-300">{entry.text}</p>}
                  {entry.kind === 'err' && <p className="text-red-400">{entry.text}</p>}
                  {entry.kind === 'help' && (
                    <dl className="grid grid-cols-[auto_1fr] gap-x-4 text-zinc-300">
                      {Object.entries(labels.help).map(([key, text]) => (
                        <React.Fragment key={key}>
                          <dt className="text-emerald-400">{usage[key as keyof typeof usage]}</dt>
                          <dd>{text}</dd>
                        </React.Fragment>
                      ))}
                    </dl>
                  )}
                  {entry.kind === 'ls' && (
                    <ul className="flex flex-wrap gap-x-5">
                      {routes.map((route) => (
                        <li key={route.href}>
                          <a
                            href={route.href}
                            className="text-sky-400 underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
                          >
                            {clean(route.href) || '~'}/
                          </a>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
            <form
              className="flex items-center"
              onSubmit={(e) => {
                e.preventDefault()
                run(value)
              }}
            >
              <label htmlFor={`${id}-cmd`}>{prompt}</label>
              <input
                ref={input}
                id={`${id}-cmd`}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                onKeyDown={onKeyDown}
                aria-label={labels.command}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                className="min-w-0 flex-1 bg-transparent caret-emerald-400 outline-none"
              />
            </form>
          </div>
          <div className="flex flex-wrap gap-2 border-zinc-800 border-t p-3">
            {['help', 'ls', 'cd ~', 'search '].map((command) => (
              <button
                key={command}
                type="button"
                onClick={() => {
                  if (command.endsWith(' ')) {
                    setValue(command)
                    input.current?.focus()
                  } else run(command)
                }}
                className="relative rounded-md border border-zinc-700 px-2.5 py-1 text-xs text-zinc-300 transition-colors hover:border-zinc-500 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 motion-reduce:transition-none pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]"
              >
                {command.endsWith(' ') ? `${command}…` : command}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

export { NotFound04 }
