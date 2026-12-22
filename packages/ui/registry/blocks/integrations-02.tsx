'use client'

import { CheckIcon, ShieldCheckIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer'
import { SearchField } from '@/components/ui/search-field'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'

export interface MarketplaceApp {
  name: string
  /** One line on what it does together with the product. */
  description: string
  category: string
  /** Who makes it, shown in the details. */
  publisher?: string
  /** What it may read or do once installed, one line each, listed in the details. */
  permissions?: string[]
  /** Installed when the block first shows. */
  installed?: boolean
  /** Letters on the logo. Defaults to the first letter of the name. */
  letter?: string
  /** Any CSS color for the logo. Defaults to the chart colors in turn. */
  color?: string
}

export interface Integrations02Labels {
  search: string
  categories: string
  all: string
  /** The filter that keeps only installed apps, and the word on their cards. */
  installed: string
  /** Read by screen readers as the grid changes. */
  results: (count: number) => string
  /** `{query}` is replaced with the search. */
  empty: string
  /** The button on each card that opens the details. */
  details: (name: string) => string
  /** Heading of the permissions in the details. */
  permissions: string
  /** `{publisher}` is replaced with who makes the app. */
  by: string
  install: string
  uninstall: string
}

export interface Integrations02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small line above the heading. `null` hides it. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  description?: React.ReactNode | null
  apps?: MarketplaceApp[]
  /** Called when an app is installed or removed, from its switch or its details. */
  onInstalledChange?: (name: string, installed: boolean) => void
  labels?: Partial<Integrations02Labels>
}

const defaultApps: MarketplaceApp[] = [
  {
    name: 'Relay',
    category: 'Communication',
    description: 'Post updates to any channel.',
    publisher: 'Relay Labs',
    permissions: ['Read your channel list', 'Post messages as the app'],
    installed: true,
  },
  {
    name: 'Forge',
    category: 'Developer tools',
    description: 'Link commits and pull requests to tasks.',
    publisher: 'Forge Inc.',
    permissions: ['Read repositories you pick', 'Comment on pull requests'],
  },
  {
    name: 'Tally',
    category: 'Analytics',
    description: 'Send every event to your dashboards.',
    publisher: 'Tally',
    permissions: ['Read project activity'],
    installed: true,
  },
  {
    name: 'Ledgerly',
    category: 'Finance',
    description: 'Turn paid invoices into closed tasks.',
    publisher: 'Ledgerly',
    permissions: ['Read invoices', 'Update task status'],
  },
  {
    name: 'Vaultbox',
    category: 'Storage',
    description: 'Attach files without uploading twice.',
    publisher: 'Vaultbox',
    permissions: ['Read files you share', 'Create links'],
  },
  {
    name: 'Tracebit',
    category: 'Developer tools',
    description: 'Open a task for every new error.',
    publisher: 'Tracebit',
    permissions: ['Create tasks', 'Read error reports'],
  },
  {
    name: 'Northstar',
    category: 'CRM',
    description: 'Keep deals and accounts in sync.',
    publisher: 'Northstar',
    permissions: ['Read and edit contacts', 'Read deals'],
  },
  {
    name: 'Pigeon',
    category: 'Communication',
    description: 'Reply to threads from your inbox.',
    publisher: 'Pigeon Mail',
    permissions: ['Read thread titles', 'Send replies as you'],
  },
  {
    name: 'Quill',
    category: 'Docs',
    description: 'Embed live docs in any task.',
    publisher: 'Quill',
    permissions: ['Read docs you link'],
  },
]

const defaultLabels: Integrations02Labels = {
  search: 'Search apps…',
  categories: 'Categories',
  all: 'All apps',
  installed: 'Installed',
  results: (count) => `${count} ${count === 1 ? 'app' : 'apps'}`,
  empty: 'Nothing matches “{query}”.',
  details: (name) => `${name} details`,
  permissions: 'It will be able to',
  by: 'By {publisher}',
  install: 'Install',
  uninstall: 'Uninstall',
}

const palette = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
]

// The filter value for "only installed", which no category can be called by accident.
const INSTALLED = '\0installed'

/**
 * An app marketplace, like the integrations page inside a product: categories down the side
 * with counts, a search, and a grid of apps that each install with a switch. Opening an app
 * slides in its details with who makes it and what it will be able to do, so people see the
 * permissions before they say yes.
 */
function Integrations02({
  eyebrow = 'Marketplace',
  title = 'Add apps to your workspace',
  description = 'Browse what works with your workspace, see what each app can do and switch it on.',
  apps = defaultApps,
  onInstalledChange,
  labels: labelsProp,
  className,
  ...props
}: Integrations02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const [query, setQuery] = React.useState('')
  const [filter, setFilter] = React.useState('')
  const [open, setOpen] = React.useState(false)
  // Kept after closing, so the details stay on screen while the drawer slides away.
  const [selected, setSelected] = React.useState<string | null>(null)
  const [installed, setInstalled] = React.useState(
    () => new Set(apps.filter((app) => app.installed).map((app) => app.name)),
  )

  const toggle = (name: string, on: boolean) => {
    setInstalled((previous) => {
      const next = new Set(previous)
      if (on) next.add(name)
      else next.delete(name)
      return next
    })
    onInstalledChange?.(name, on)
  }

  const colored = apps.map((app, i) => ({
    ...app,
    color: app.color ?? palette[i % palette.length],
  }))
  const categories = [...new Set(apps.map((app) => app.category))]
  const q = query.trim().toLowerCase()
  const shown = colored.filter(
    (app) =>
      (!filter || (filter === INSTALLED ? installed.has(app.name) : app.category === filter)) &&
      (!q || `${app.name} ${app.description} ${app.category}`.toLowerCase().includes(q)),
  )
  const current = colored.find((app) => app.name === selected)

  const filters = [
    { value: '', label: labels.all, count: apps.length },
    { value: INSTALLED, label: labels.installed, count: installed.size },
    ...categories.map((name) => ({
      value: name,
      label: name,
      count: apps.filter((app) => app.category === name).length,
    })),
  ]

  return (
    <section
      data-slot="block-integrations-02"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-4 py-16 @md:px-6 @3xl:py-24">
        <div className="max-w-2xl">
          {eyebrow != null && (
            <p className="mb-3 text-eyebrow text-muted-foreground uppercase">{eyebrow}</p>
          )}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description != null && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}
        </div>

        <div className="mt-10 grid gap-6 @3xl:grid-cols-[13rem_1fr] @3xl:gap-10">
          <nav aria-label={labels.categories} className="min-w-0">
            <ul className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 [scrollbar-width:none] @3xl:mx-0 @3xl:flex-col @3xl:overflow-visible @3xl:px-0">
              {filters.map((item, i) => (
                <li key={item.value} className={cn(i === 1 && '@3xl:mb-3')}>
                  <button
                    type="button"
                    aria-pressed={filter === item.value}
                    onClick={() => setFilter(item.value)}
                    className="relative flex h-9 w-full items-center justify-between gap-3 whitespace-nowrap rounded-lg px-3 text-muted-foreground text-sm outline-none transition-colors duration-(--duration-fast,150ms) pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-1 hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-pressed:bg-muted aria-pressed:font-medium aria-pressed:text-foreground motion-reduce:transition-none"
                  >
                    {item.label}
                    <span className="text-muted-foreground text-xs tabular-nums">{item.count}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <div className="min-w-0">
            <SearchField
              aria-label={labels.search}
              placeholder={labels.search}
              value={query}
              onValueChange={setQuery}
            />
            <p aria-live="polite" className="sr-only">
              {labels.results(shown.length)}
            </p>
            {shown.length > 0 ? (
              <ul className="mt-4 grid gap-3 @xl:grid-cols-2 @5xl:grid-cols-3">
                {shown.map((app) => {
                  const on = installed.has(app.name)
                  return (
                    <li
                      key={app.name}
                      data-installed={on ? '' : undefined}
                      className="group/app relative flex flex-col gap-3 rounded-2xl border bg-card p-4 text-card-foreground transition-colors duration-(--duration-fast,150ms) focus-within:border-ring hover:bg-muted/40 data-installed:border-primary/40 motion-reduce:transition-none"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <Lettermark letter={app.letter ?? app.name.charAt(0)} color={app.color} />
                        <Switch
                          checked={on}
                          onCheckedChange={(value) => toggle(app.name, value)}
                          aria-label={app.name}
                          className="z-(--z-raised,10)"
                        />
                      </div>
                      <div className="min-w-0">
                        {/* The whole card opens the details; the switch sits above this stretched button. */}
                        <button
                          type="button"
                          aria-label={labels.details(app.name)}
                          aria-haspopup="dialog"
                          onClick={() => {
                            setSelected(app.name)
                            setOpen(true)
                          }}
                          className="font-medium outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50"
                        >
                          {app.name}
                        </button>
                        <p className="mt-0.5 text-muted-foreground text-sm">{app.description}</p>
                      </div>
                      <div className="mt-auto flex items-center gap-2 text-caption text-muted-foreground">
                        <span>{app.category}</span>
                        {on && (
                          <span className="inline-flex items-center gap-1 text-primary">
                            <CheckIcon aria-hidden className="size-3.5" />
                            {labels.installed}
                          </span>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="mt-4 rounded-2xl border border-dashed p-8 text-center text-muted-foreground text-sm">
                {labels.empty.replace('{query}', query.trim())}
              </p>
            )}
          </div>
        </div>
      </div>

      <Drawer open={open && current != null} onOpenChange={setOpen}>
        <DrawerContent side="right" className="w-full max-w-md">
          {current && (
            <>
              <DrawerHeader className="pt-6">
                <Lettermark
                  letter={current.letter ?? current.name.charAt(0)}
                  color={current.color}
                  className="mb-3 size-14 text-2xl"
                />
                <DrawerTitle>{current.name}</DrawerTitle>
                <DrawerDescription>{current.description}</DrawerDescription>
                <p className="text-caption text-muted-foreground">
                  {current.category}
                  {current.publisher && ` · ${labels.by.replace('{publisher}', current.publisher)}`}
                </p>
              </DrawerHeader>
              <DrawerBody>
                {current.permissions && current.permissions.length > 0 && (
                  <>
                    <h3 className="mb-3 flex items-center gap-2 font-medium text-sm">
                      <ShieldCheckIcon aria-hidden className="size-4 text-muted-foreground" />
                      {labels.permissions}
                    </h3>
                    <ul className="divide-y rounded-xl border text-sm">
                      {current.permissions.map((permission) => (
                        <li key={permission} className="flex items-start gap-2.5 px-3 py-2.5">
                          <CheckIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
                          {permission}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </DrawerBody>
              <DrawerFooter>
                {installed.has(current.name) ? (
                  <Button variant="outline" onClick={() => toggle(current.name, false)}>
                    {labels.uninstall}
                  </Button>
                ) : (
                  <Button onClick={() => toggle(current.name, true)}>{labels.install}</Button>
                )}
              </DrawerFooter>
            </>
          )}
        </DrawerContent>
      </Drawer>
    </section>
  )
}

/** A made-up logo: the app's letters in its color, on a tint of it. */
function Lettermark({
  letter,
  color,
  className,
}: {
  letter: string
  color?: string
  className?: string
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'flex size-10 shrink-0 items-center justify-center rounded-xl border border-[color-mix(in_oklab,var(--logo)_35%,transparent)] bg-[color-mix(in_oklab,var(--logo)_14%,var(--background))] font-bold text-[color-mix(in_oklab,var(--logo)_70%,var(--foreground))]',
        className,
      )}
      style={{ '--logo': color } as React.CSSProperties}
    >
      {letter}
    </span>
  )
}

export { Integrations02 }
