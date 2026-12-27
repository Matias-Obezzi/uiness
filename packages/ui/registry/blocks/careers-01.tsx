'use client'

import {
  BriefcaseIcon,
  CheckIcon,
  ChevronDownIcon,
  FileTextIcon,
  GlobeIcon,
  GraduationCapIcon,
  HeartPulseIcon,
  type LucideIcon,
  MapPinIcon,
  PlaneIcon,
  SparklesIcon,
  SunIcon,
  XIcon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Dropzone } from '@/components/ui/dropzone'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import { Reveal } from '@/components/ui/reveal'
import { SearchField } from '@/components/ui/search-field'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'

export interface CareersPhoto {
  src: string
  alt: string
}

export interface CareersPerk {
  icon?: LucideIcon
  title: string
  description: string
}

export interface CareersRole {
  /** Unique; it is what `onApply` receives with the role. */
  id: string
  title: string
  department: string
  /** A city, like `Lisbon`. The location filter offers every one found. */
  location: string
  /** Open to people working from anywhere. */
  remote?: boolean
  /** Like `Full time` or `Contract`. */
  type?: string
  /** One line under the title. */
  summary?: React.ReactNode
  /** What shows when the role opens, above the form. */
  description?: React.ReactNode
}

export interface CareersApplication {
  name: string
  email: string
  cv: File
  /** The web addresses given, split on spaces, commas or new lines. */
  links: string[]
}

export interface CareersLabels {
  perks: string
  openRoles: string
  /** `{count}` is replaced. */
  count: string
  search: string
  /** Accessible name of the row of department chips. */
  department: string
  allDepartments: string
  location: string
  allLocations: string
  remoteOnly: string
  remote: string
  empty: string
  apply: string
  name: string
  email: string
  cv: string
  cvPrompt: string
  removeCv: string
  links: string
  linksPlaceholder: string
  optional: string
  required: string
  invalidEmail: string
  invalidLinks: string
  submit: string
  pending: string
  /** Shown when `onApply` throws without a message of its own. */
  error: string
  successTitle: string
  /** `{name}`, `{email}` and `{role}` are replaced. */
  successDescription: string
}

export interface Careers01Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** An optional small line above the heading. Off unless you pass one. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  /** The lead under the heading. `null` hides it. */
  description?: React.ReactNode | null
  /** Up to five team photos for the collage. The first one is the big one. An empty list hides it. */
  photos?: CareersPhoto[]
  /** An empty list hides the perks. */
  perks?: CareersPerk[]
  roles?: CareersRole[]
  /** Called with the role and the form once it passes. Return a promise to wait; throw to show an error. */
  onApply?: (role: CareersRole, application: CareersApplication) => void | Promise<void>
  /** Largest CV accepted, in bytes. Default 10 MB. */
  maxCvSize?: number
  labels?: Partial<CareersLabels>
}

const defaultPhotos: CareersPhoto[] = [
  { src: '/img/photos/baristas.jpg', alt: 'Baristas at work in the café on our ground floor' },
  { src: '/img/photos/laptop.jpg', alt: 'An engineer typing at a desk by the window' },
  { src: '/img/photos/editing.jpg', alt: 'An editor cutting video in a dark room' },
  { src: '/img/photos/workplace.jpg', alt: 'The kitchen, with wooden drawers and warm lamps' },
  { src: '/img/photos/wood-room.jpg', alt: 'A quiet room with a yellow chair and a plant' },
]

const defaultPerks: CareersPerk[] = [
  {
    icon: GlobeIcon,
    title: 'Work from anywhere',
    description: 'Most roles are remote, with hubs in three cities if you like a desk.',
  },
  {
    icon: HeartPulseIcon,
    title: 'Health, fully covered',
    description: 'Medical, dental and vision for you and your family.',
  },
  {
    icon: SunIcon,
    title: '30 days off',
    description: 'Plus local holidays, and a week between Christmas and New Year.',
  },
  {
    icon: GraduationCapIcon,
    title: 'Learning budget',
    description: '€2,000 a year for books, courses and conferences.',
  },
  {
    icon: PlaneIcon,
    title: 'Twice yearly offsites',
    description: 'A week together somewhere new, to plan and to unwind.',
  },
  {
    icon: SparklesIcon,
    title: 'Equity for everyone',
    description: 'Every hire gets stock options, with ten years to exercise.',
  },
]

const defaultRoles: CareersRole[] = [
  {
    id: 'senior-frontend',
    title: 'Senior Frontend Engineer',
    department: 'Engineering',
    location: 'Lisbon',
    remote: true,
    type: 'Full time',
    summary: 'Build the editor thousands of teams use every day.',
    description: (
      <>
        <p>You will own parts of our React editor, from the first sketch to the release.</p>
        <ul className="mt-3 list-disc space-y-1 pl-5">
          <li>Five years or more building for the web.</li>
          <li>Care for accessibility, performance and the small details.</li>
          <li>Comfortable writing a design doc and defending it kindly.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'platform',
    title: 'Platform Engineer',
    department: 'Engineering',
    location: 'Berlin',
    remote: true,
    type: 'Full time',
    summary: 'Keep a fleet of databases fast, safe and boring.',
    description: <p>Postgres, Kubernetes and a love for runbooks that nobody has to read.</p>,
  },
  {
    id: 'product-designer',
    title: 'Product Designer',
    department: 'Design',
    location: 'New York',
    type: 'Full time',
    summary: 'Shape how people plan their work, end to end.',
    description: <p>Research, flows, prototypes and the pixels, with engineers beside you.</p>,
  },
  {
    id: 'brand-designer',
    title: 'Brand Designer',
    department: 'Design',
    location: 'Lisbon',
    type: 'Contract',
    summary: 'Give the brand a voice on the site, in decks and at events.',
    description: <p>Six months to start, with a path to full time.</p>,
  },
  {
    id: 'content-lead',
    title: 'Content Marketing Lead',
    department: 'Marketing',
    location: 'New York',
    remote: true,
    type: 'Full time',
    summary: 'Tell the stories of the teams who use the product.',
    description: <p>Write, edit and plan the blog, the newsletter and customer stories.</p>,
  },
  {
    id: 'support',
    title: 'Customer Support Specialist',
    department: 'Support',
    location: 'Berlin',
    remote: true,
    type: 'Full time',
    summary: 'Be the first person our customers talk to.',
    description: <p>Answer by chat and email, and turn what you hear into fixes.</p>,
  },
]

const defaultLabels: CareersLabels = {
  perks: 'Why you will like it here',
  openRoles: 'Open roles',
  count: '{count} open roles',
  search: 'Search roles…',
  department: 'Department',
  allDepartments: 'All',
  location: 'Location',
  allLocations: 'All locations',
  remoteOnly: 'Remote only',
  remote: 'Remote',
  empty: 'No roles match. Try another search or filter.',
  apply: 'Apply for this role',
  name: 'Full name',
  email: 'Email',
  cv: 'CV',
  cvPrompt: 'Drop your CV here, or click to choose',
  removeCv: 'Remove CV',
  links: 'Links',
  linksPlaceholder: 'LinkedIn, GitHub or portfolio',
  optional: 'optional',
  required: 'This field is required.',
  invalidEmail: 'Enter an email address like name@example.com.',
  invalidLinks: 'Use full addresses that start with https://.',
  submit: 'Send application',
  pending: 'Sending…',
  error: 'Your application did not go through. Try again in a moment.',
  successTitle: 'Application sent',
  successDescription:
    'Thanks, {name}. We will reply to {email} about the {role} role within a week.',
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))
const splitLinks = (text: string) => text.split(/[\s,]+/).filter(Boolean)
const isWebAddress = (link: string) => {
  try {
    return /^https?:$/.test(new URL(link).protocol)
  } catch {
    return false
  }
}
const formatSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`

/** Where each photo sits in the collage: the first fills two rows, the rest tile beside it. */
const tiles = [
  'col-span-2 row-span-2',
  'col-start-3',
  'col-start-3 row-start-2',
  'row-start-3',
  'col-span-2 row-start-3',
]

const chip =
  'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] inline-flex h-8 items-center gap-2 rounded-full border px-3 font-medium text-sm outline-none transition-colors duration-(--duration-fast,150ms) focus-visible:ring-[3px] focus-visible:ring-ring/50'

/**
 * A careers section: the headline beside a collage of team photos, the perks, and the open
 * roles. Roles filter by department, location and remote, and by a search, with counts on
 * every chip. Each role opens in place to its description and a form that takes a CV by drop
 * or pick, checks every field, and turns into a confirmation.
 */
function Careers01({
  eyebrow,
  title = 'Do the best work of your life',
  description = 'We are a small team building tools for teams everywhere. Come help, from wherever you are.',
  photos = defaultPhotos,
  perks = defaultPerks,
  roles = defaultRoles,
  onApply = () => wait(900),
  maxCvSize = 10 * 1024 * 1024,
  labels: labelsProp,
  className,
  ...props
}: Careers01Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const perksId = React.useId()
  const rolesId = React.useId()
  const [query, setQuery] = React.useState('')
  const [department, setDepartment] = React.useState<string | null>(null)
  const [location, setLocation] = React.useState('')
  const [remoteOnly, setRemoteOnly] = React.useState(false)
  const [open, setOpen] = React.useState<string | null>(null)

  const departments = [...new Set(roles.map((role) => role.department))]
  const locations = [...new Set(roles.map((role) => role.location))]
  const needle = query.trim().toLowerCase()
  // Everything but the department, so each chip counts what picking it would show.
  const base = roles.filter(
    (role) =>
      (!location || role.location === location) &&
      (!remoteOnly || role.remote) &&
      (!needle ||
        `${role.title} ${role.department} ${role.location}`.toLowerCase().includes(needle)),
  )
  const countIn = (name: string | null) =>
    name ? base.filter((role) => role.department === name).length : base.length
  const shown = department ? base.filter((role) => role.department === department) : base

  return (
    <section
      data-slot="block-careers-01"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-16 @3xl:py-24">
        <div className="grid items-center gap-12 @4xl:grid-cols-2 @4xl:gap-16">
          <div>
            {eyebrow != null && (
              <p className="mb-3 text-eyebrow text-muted-foreground uppercase">{eyebrow}</p>
            )}
            <h2 id={headingId} className="text-balance text-title">
              {title}
            </h2>
            {description != null && (
              <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
            )}
            <a
              href={`#${rolesId}`}
              className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] mt-8 inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-5 font-medium text-primary-foreground text-sm outline-none transition-colors hover:bg-primary/90 focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <BriefcaseIcon aria-hidden className="size-4" />
              {fill(labels.count, { count: roles.length })}
            </a>
          </div>
          {photos.length > 0 && (
            <ul className="grid aspect-[4/3] grid-cols-3 grid-rows-3 gap-3">
              {photos.slice(0, 5).map((photo, i) => (
                <li
                  key={photo.src}
                  className={cn(
                    'group overflow-hidden rounded-2xl bg-muted fill-mode-backwards duration-(--duration-slow,300ms) animate-in fade-in-0 zoom-in-95 motion-reduce:animate-none',
                    tiles[i],
                  )}
                  style={{ animationDelay: `${i * 70}ms` }}
                >
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    loading="lazy"
                    className="size-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
                  />
                </li>
              ))}
            </ul>
          )}
        </div>

        {perks.length > 0 && (
          <div className="mt-20 @3xl:mt-24">
            <h3 id={perksId} className="text-heading">
              {labels.perks}
            </h3>
            <Reveal
              stagger={60}
              aria-labelledby={perksId}
              className="mt-8 grid gap-4 @xl:grid-cols-2 @4xl:grid-cols-3"
            >
              {perks.map(({ icon: Icon = SparklesIcon, ...perk }) => (
                <div key={perk.title} className="flex gap-4 rounded-2xl border bg-card p-5">
                  <span
                    aria-hidden
                    className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted ring-1 ring-border"
                  >
                    <Icon className="size-4.5" />
                  </span>
                  <div>
                    <h4 className="font-medium">{perk.title}</h4>
                    <p className="mt-1 text-pretty text-muted-foreground text-sm">
                      {perk.description}
                    </p>
                  </div>
                </div>
              ))}
            </Reveal>
          </div>
        )}

        <div id={rolesId} className="mt-20 scroll-mt-24 @3xl:mt-24">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-heading">{labels.openRoles}</h3>
            <p aria-live="polite" className="text-muted-foreground text-sm tabular-nums">
              {fill(labels.count, { count: shown.length })}
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-4">
            <div className="flex flex-col gap-3 @2xl:flex-row @2xl:items-center">
              <SearchField
                value={query}
                onValueChange={setQuery}
                labels={{ placeholder: labels.search }}
                className="@2xl:max-w-xs"
              />
              <NativeSelect
                aria-label={labels.location}
                value={location}
                onChange={(event) => setLocation(event.target.value)}
              >
                <option value="">{labels.allLocations}</option>
                {locations.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </NativeSelect>
              <Label className="gap-2.5 font-normal @2xl:ml-auto">
                <Switch checked={remoteOnly} onCheckedChange={setRemoteOnly} />
                {labels.remoteOnly}
              </Label>
            </div>
            {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would bring a border and a legend to undo */}
            <div role="group" aria-label={labels.department} className="flex flex-wrap gap-2">
              {[null, ...departments].map((name) => {
                const pressed = department === name
                return (
                  <button
                    key={name ?? '*'}
                    type="button"
                    aria-pressed={pressed}
                    onClick={() => setDepartment(name)}
                    className={cn(
                      chip,
                      pressed
                        ? 'border-foreground bg-foreground text-background'
                        : 'bg-background text-muted-foreground hover:bg-accent hover:text-foreground',
                    )}
                  >
                    {name ?? labels.allDepartments}
                    <span className={cn('tabular-nums', pressed ? 'opacity-70' : 'opacity-60')}>
                      {countIn(name)}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {shown.length === 0 ? (
            <p className="mt-6 rounded-2xl border border-dashed px-6 py-12 text-center text-muted-foreground">
              {labels.empty}
            </p>
          ) : (
            <ul className="mt-6 flex flex-col gap-3">
              {shown.map((role) => (
                <li key={role.id}>
                  <Role
                    role={role}
                    open={open === role.id}
                    onOpenChange={(next) => setOpen(next ? role.id : null)}
                    onApply={onApply}
                    maxCvSize={maxCvSize}
                    labels={labels}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  )
}

function Role({
  role,
  open,
  onOpenChange,
  onApply,
  maxCvSize,
  labels,
}: {
  role: CareersRole
  open: boolean
  onOpenChange: (open: boolean) => void
  onApply: (role: CareersRole, application: CareersApplication) => void | Promise<void>
  maxCvSize: number
  labels: CareersLabels
}) {
  return (
    <Collapsible
      open={open}
      onOpenChange={onOpenChange}
      data-slot="careers-role"
      className="group/role rounded-2xl border bg-card transition-[box-shadow,border-color] duration-(--duration-normal,200ms) data-[state=open]:border-foreground/20 data-[state=open]:shadow-md"
    >
      <h4>
        <CollapsibleTrigger className="flex w-full items-center gap-4 rounded-2xl p-5 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 @md:p-6">
          <span className="min-w-0 flex-1">
            <span className="block font-medium text-subheading">{role.title}</span>
            {role.summary != null && (
              <span className="mt-1 block text-pretty text-muted-foreground text-sm">
                {role.summary}
              </span>
            )}
            <span className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-caption text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <BriefcaseIcon aria-hidden className="size-3.5" />
                {role.department}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPinIcon aria-hidden className="size-3.5" />
                {role.location}
              </span>
              {role.remote && (
                <span className="inline-flex items-center gap-1.5">
                  <GlobeIcon aria-hidden className="size-3.5" />
                  {labels.remote}
                </span>
              )}
              {role.type && <span>{role.type}</span>}
            </span>
          </span>
          <ChevronDownIcon
            aria-hidden
            className="size-5 shrink-0 text-muted-foreground transition-transform duration-(--duration-normal,200ms) group-data-[state=open]/role:rotate-180 motion-reduce:transition-none"
          />
        </CollapsibleTrigger>
      </h4>
      <CollapsibleContent>
        <div className="border-t px-5 pt-5 pb-6 @md:px-6">
          {role.description != null && (
            <div className="max-w-2xl text-pretty text-muted-foreground text-sm leading-relaxed">
              {role.description}
            </div>
          )}
          <ApplyForm role={role} onApply={onApply} maxCvSize={maxCvSize} labels={labels} />
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}

type Field = 'name' | 'email' | 'cv' | 'links'
type Errors = Partial<Record<Field, string>>

function ApplyForm({
  role,
  onApply,
  maxCvSize,
  labels,
}: {
  role: CareersRole
  onApply: (role: CareersRole, application: CareersApplication) => void | Promise<void>
  maxCvSize: number
  labels: CareersLabels
}) {
  const ids = { name: React.useId(), email: React.useId(), cv: React.useId(), links: React.useId() }
  const [name, setName] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [links, setLinks] = React.useState('')
  const [cv, setCv] = React.useState<File | null>(null)
  const [errors, setErrors] = React.useState<Errors>({})
  const [status, setStatus] = React.useState<'idle' | 'pending' | 'sent'>('idle')
  const [failure, setFailure] = React.useState<string | null>(null)
  const doneRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    if (status === 'sent') doneRef.current?.focus()
  }, [status])

  const check = (values: { name: string; email: string; links: string; cv: File | null }) => {
    const next: Errors = {}
    if (!values.name.trim()) next.name = labels.required
    if (!values.email.trim()) next.email = labels.required
    else if (!EMAIL.test(values.email.trim())) next.email = labels.invalidEmail
    if (!values.cv) next.cv = labels.required
    if (!splitLinks(values.links).every(isWebAddress)) next.links = labels.invalidLinks
    return next
  }
  // Once a field has complained, it re-checks as you type so the message leaves as soon as it is fixed.
  const recheck = (field: Field, values: Parameters<typeof check>[0]) => {
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: check(values)[field] }))
  }

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (status === 'pending') return
    const next = check({ name, email, links, cv })
    setErrors(next)
    const first = (['name', 'email', 'cv', 'links'] as Field[]).find((f) => next[f])
    if (first || !cv) {
      if (first) document.getElementById(ids[first])?.focus()
      return
    }
    setFailure(null)
    setStatus('pending')
    try {
      await onApply(role, { name: name.trim(), email: email.trim(), cv, links: splitLinks(links) })
      setStatus('sent')
    } catch (err) {
      setFailure(err instanceof Error && err.message ? err.message : labels.error)
      setStatus('idle')
    }
  }

  const describe = (field: Field) => ({
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? `${ids[field]}-error` : undefined,
  })
  const errorFor = (field: Field) =>
    errors[field] ? (
      <p id={`${ids[field]}-error`} className="text-destructive text-xs">
        {errors[field]}
      </p>
    ) : null

  if (status === 'sent') {
    return (
      <div
        ref={doneRef}
        tabIndex={-1}
        role="status"
        className="mt-6 flex items-start gap-4 rounded-2xl bg-muted/50 p-5 outline-none duration-(--duration-slow,300ms) animate-in fade-in-0 zoom-in-95 motion-reduce:animate-none"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <CheckIcon aria-hidden className="size-5" />
        </span>
        <div>
          <p className="font-medium">{labels.successTitle}</p>
          <p className="mt-1 text-pretty text-muted-foreground text-sm">
            {fill(labels.successDescription, {
              name: name.trim().split(' ')[0] ?? name,
              email: email.trim(),
              role: role.title,
            })}
          </p>
        </div>
      </div>
    )
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      aria-label={`${labels.apply}: ${role.title}`}
      className="mt-6 grid gap-5 rounded-2xl bg-muted/40 p-5 @md:grid-cols-2"
    >
      <p className="font-medium @md:col-span-2">{labels.apply}</p>
      <div className="flex flex-col gap-2">
        <Label htmlFor={ids.name}>{labels.name}</Label>
        <Input
          id={ids.name}
          autoComplete="name"
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            recheck('name', { name: event.target.value, email, links, cv })
          }}
          className="h-10 bg-background"
          {...describe('name')}
        />
        {errorFor('name')}
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={ids.email}>{labels.email}</Label>
        <Input
          id={ids.email}
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            recheck('email', { name, email: event.target.value, links, cv })
          }}
          className="h-10 bg-background"
          {...describe('email')}
        />
        {errorFor('email')}
      </div>
      <div className="flex flex-col gap-2 @md:col-span-2">
        <span id={`${ids.cv}-label`} className="font-medium text-sm leading-none">
          {labels.cv}
        </span>
        {cv ? (
          <div className="flex items-center gap-3 rounded-lg border bg-background p-3">
            <FileTextIcon aria-hidden className="size-5 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium text-sm">{cv.name}</span>
              <span className="text-caption text-muted-foreground">{formatSize(cv.size)}</span>
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={labels.removeCv}
              onClick={() => {
                setCv(null)
                // The drop zone comes back in the file's place; keep the focus where the user was.
                requestAnimationFrame(() => document.getElementById(ids.cv)?.focus())
              }}
            >
              <XIcon aria-hidden />
            </Button>
          </div>
        ) : (
          <Dropzone
            id={ids.cv}
            accept=".pdf,.doc,.docx"
            maxSize={maxCvSize}
            preview={false}
            aria-labelledby={`${ids.cv}-label ${ids.cv}-prompt`}
            onFiles={([file]) => {
              if (!file) return
              setCv(file)
              recheck('cv', { name, email, links, cv: file })
            }}
            onRejected={([rejection]) => {
              if (rejection) setErrors((prev) => ({ ...prev, cv: rejection.message }))
            }}
            className="bg-background aria-invalid:border-destructive"
            {...describe('cv')}
          >
            <FileTextIcon aria-hidden className="size-6 text-muted-foreground" />
            <span id={`${ids.cv}-prompt`} className="font-medium text-sm">
              {labels.cvPrompt}
            </span>
          </Dropzone>
        )}
        {errorFor('cv')}
      </div>
      <div className="flex flex-col gap-2 @md:col-span-2">
        <Label htmlFor={ids.links}>
          {labels.links}
          <span className="font-normal text-muted-foreground">({labels.optional})</span>
        </Label>
        <Input
          id={ids.links}
          type="text"
          inputMode="url"
          placeholder={labels.linksPlaceholder}
          value={links}
          onChange={(event) => {
            setLinks(event.target.value)
            recheck('links', { name, email, links: event.target.value, cv })
          }}
          className="h-10 bg-background"
          {...describe('links')}
        />
        {errorFor('links')}
      </div>
      {failure && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-destructive text-sm @md:col-span-2"
        >
          {failure}
        </p>
      )}
      <Button type="submit" size="lg" loading={status === 'pending'} className="@md:col-span-2">
        {status === 'pending' ? labels.pending : labels.submit}
      </Button>
    </form>
  )
}

export { Careers01 }
