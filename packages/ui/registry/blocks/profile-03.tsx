'use client'

import {
  CalendarIcon,
  CheckIcon,
  ClockIcon,
  GlobeIcon,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
  PlusIcon,
  QuoteIcon,
  ThumbsUpIcon,
  UserPlusIcon,
} from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { AvatarGroup, type AvatarGroupItem } from '@/components/ui/avatar-group'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CopyButton } from '@/components/ui/copy-button'
import { cn } from '@/lib/utils'

export interface ProfessionalPerson {
  name: string
  /** The line under the name, like "Staff product designer at Fieldnote". */
  headline?: string
  location?: string
  /** The avatar picture. Without it the initials show. */
  image?: string
  /** A badge beside the name, like "Open to work". `null` hides it. */
  status?: string | null
  about?: React.ReactNode
}

export interface ExperienceEntry {
  role: string
  company: string
  /** Already formatted, like "2022 – now". */
  period: string
  location?: string
  description?: React.ReactNode
  /** A square logo. Without it the company's first letter stands in. */
  logo?: string
}

export interface Skill {
  name: string
  /** How many people vouched for it before you. */
  endorsements: number
  /** A few of them, as faces. */
  endorsers?: AvatarGroupItem[]
}

export interface Recommendation {
  quote: React.ReactNode
  name: string
  /** Their role and how they know the person, like "Engineering lead, worked together at Fieldnote". */
  relation: string
  image?: string
}

export interface ProfessionalContact {
  email?: string
  phone?: string
  website?: { label: string; href: string }
  /** A line about when they answer, like "Replies within a day". */
  availability?: string
  /** A booking link for the big button. `null` hides it. */
  booking?: { label: string; href: string } | null
}

export interface Profile03Labels {
  connect: string
  pending: string
  message: string
  connections: string
  about: string
  experience: string
  skills: string
  /** The button's words. */
  endorse: string
  endorsed: string
  /** What screen readers hear for the button, with the skill. It is a pressed toggle. */
  endorseSkill: (skill: string) => string
  endorsements: (count: number) => string
  recommendations: string
  contact: string
  email: string
  phone: string
  website: string
  copyEmail: string
}

export interface Profile03Props extends Omit<React.ComponentProps<'section'>, 'children'> {
  person?: ProfessionalPerson
  connections?: number
  onConnect?: (pending: boolean) => void
  onMessage?: () => void
  experience?: ExperienceEntry[]
  skills?: Skill[]
  /** Called when you vouch for a skill or take it back. */
  onEndorse?: (skill: string, endorsed: boolean) => void
  recommendations?: Recommendation[]
  /** The card beside the page. `null` hides it. */
  contact?: ProfessionalContact | null
  locale?: string
  labels?: Partial<Profile03Labels>
}

const defaultLabels: Profile03Labels = {
  connect: 'Connect',
  pending: 'Pending',
  message: 'Message',
  connections: 'connections',
  about: 'About',
  experience: 'Experience',
  skills: 'Skills',
  endorse: 'Endorse',
  endorsed: 'Endorsed',
  endorseSkill: (skill) => `Endorse ${skill}`,
  endorsements: (count) => `${count} ${count === 1 ? 'endorsement' : 'endorsements'}`,
  recommendations: 'Recommendations',
  contact: 'Contact',
  email: 'Email',
  phone: 'Phone',
  website: 'Website',
  copyEmail: 'Copy email address',
}

const defaultPerson: ProfessionalPerson = {
  name: 'Inés Duarte',
  headline: 'Staff product designer at Fieldnote · Design systems, research',
  location: 'Lisbon, Portugal',
  status: 'Open to work',
  about:
    'Twelve years turning messy workflows into calm tools. I lead design systems, run research that changes roadmaps, and still ship pixels every week.',
}

const defaultExperience: ExperienceEntry[] = [
  {
    role: 'Staff product designer',
    company: 'Fieldnote',
    period: '2022 – now',
    location: 'Remote',
    description: 'Leads the design system used by 40 engineers. Cut new screen build time by half.',
  },
  {
    role: 'Senior product designer',
    company: 'Northwind',
    period: '2018 – 2022',
    location: 'Lisbon',
    description: 'Redesigned onboarding: activation went from 31% to 54% in two quarters.',
  },
  {
    role: 'Product designer',
    company: 'Atlas Maps',
    period: '2014 – 2018',
    location: 'Porto',
  },
]

const faces: AvatarGroupItem[] = [
  { name: 'Ana Ruiz', src: '/img/gallery-1-tiny.png' },
  { name: 'Tom Becker', src: '/img/gallery-2-tiny.png' },
  { name: 'Sara Okafor', src: '/img/gallery-4-tiny.png' },
]

const defaultSkills: Skill[] = [
  { name: 'Design systems', endorsements: 48, endorsers: faces },
  { name: 'User research', endorsements: 31, endorsers: faces.slice(1) },
  { name: 'Prototyping', endorsements: 27, endorsers: faces.slice(0, 2) },
  { name: 'Accessibility', endorsements: 12 },
]

const defaultRecommendations: Recommendation[] = [
  {
    quote:
      'Inés is the designer engineers ask for. Her specs answer questions before we have them.',
    name: 'Tom Becker',
    relation: 'Engineering lead, worked together at Fieldnote',
    image: '/img/gallery-2-tiny.png',
  },
  {
    quote: 'She ran the research that killed our worst idea and found our best one. Same month.',
    name: 'Ana Ruiz',
    relation: 'VP of product, managed Inés at Northwind',
    image: '/img/gallery-1-tiny.png',
  },
]

const defaultContact: ProfessionalContact = {
  email: 'ines@example.com',
  phone: '+351 912 345 678',
  website: { label: 'ines.design', href: '#' },
  availability: 'Replies within a day',
  booking: { label: 'Book a 20 minute call', href: '#' },
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')

const touch =
  'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]'

/**
 * A professional profile, like a résumé that people can act on: headline and status, a Connect
 * button, an about line, experience down a timeline, skills that you can endorse with a count
 * that moves, recommendations in the words of colleagues, and a contact card with an email you
 * copy in one press. The contact card sits beside the page when there is room and under the
 * header when not.
 */
function Profile03({
  person = defaultPerson,
  connections = 500,
  onConnect,
  onMessage,
  experience = defaultExperience,
  skills = defaultSkills,
  onEndorse,
  recommendations = defaultRecommendations,
  contact = defaultContact,
  locale,
  labels: labelsProp,
  className,
  ...props
}: Profile03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [pending, setPending] = React.useState(false)
  const [endorsed, setEndorsed] = React.useState<ReadonlySet<string>>(() => new Set())
  const number = new Intl.NumberFormat(locale)

  const toggleEndorse = (skill: string) => {
    const next = new Set(endorsed)
    const on = !next.has(skill)
    if (on) next.add(skill)
    else next.delete(skill)
    setEndorsed(next)
    onEndorse?.(skill, on)
  }

  return (
    <section
      data-slot="block-profile-03"
      aria-labelledby={`${id}-name`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-10 @xl:px-6 @4xl:grid-cols-[minmax(0,1fr)_20rem]">
        <header className="overflow-hidden rounded-xl border bg-card">
          <div
            aria-hidden
            className="h-20 bg-linear-to-r from-primary/25 via-primary/10 to-transparent"
          />
          <div className="px-6 pb-6">
            <Avatar className="-mt-12 size-24 ring-4 ring-card">
              {person.image && <AvatarImage src={person.image} alt="" />}
              <AvatarFallback className="bg-linear-to-br from-primary to-primary/60 font-semibold text-2xl text-primary-foreground">
                {initials(person.name)}
              </AvatarFallback>
            </Avatar>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <h2 id={`${id}-name`} className="text-heading">
                {person.name}
              </h2>
              {person.status && (
                <Badge className="rounded-full bg-emerald-600 text-white">{person.status}</Badge>
              )}
            </div>
            {person.headline && <p className="mt-1 text-pretty">{person.headline}</p>}
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground text-sm">
              {person.location && (
                <span className="flex items-center gap-1">
                  <MapPinIcon aria-hidden className="size-4" />
                  {person.location}
                </span>
              )}
              <span className="font-medium text-foreground">
                {connections >= 500 ? '500+' : number.format(connections)} {labels.connections}
              </span>
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                aria-pressed={pending}
                variant={pending ? 'secondary' : 'default'}
                onClick={() => {
                  setPending(!pending)
                  onConnect?.(!pending)
                }}
                className="min-w-28"
              >
                {pending ? <ClockIcon aria-hidden /> : <UserPlusIcon aria-hidden />}
                {pending ? labels.pending : labels.connect}
              </Button>
              <Button variant="outline" onClick={onMessage}>
                <MailIcon aria-hidden />
                {labels.message}
              </Button>
            </div>
          </div>
        </header>

        {contact && (
          <aside
            aria-labelledby={`${id}-contact`}
            className="h-fit rounded-xl border bg-card p-6 @4xl:sticky @4xl:top-6 @4xl:col-start-2 @4xl:row-span-2 @4xl:row-start-1"
          >
            <h3 id={`${id}-contact`} className="font-semibold">
              {labels.contact}
            </h3>
            {contact.availability && (
              <p className="mt-1 flex items-center gap-1.5 text-muted-foreground text-sm">
                <span aria-hidden className="size-2 rounded-full bg-emerald-500" />
                {contact.availability}
              </p>
            )}
            <dl className="mt-4 flex flex-col gap-3 text-sm">
              {contact.email && (
                <div className="flex items-center gap-3">
                  <MailIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                  <dt className="sr-only">{labels.email}</dt>
                  <dd className="flex min-w-0 flex-1 items-center justify-between gap-2">
                    <a
                      href={`mailto:${contact.email}`}
                      className={cn(
                        touch,
                        'truncate rounded-sm outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50',
                      )}
                    >
                      {contact.email}
                    </a>
                    <CopyButton
                      value={contact.email}
                      label={labels.copyEmail}
                      variant="ghost"
                      size="icon"
                      className="size-8 shrink-0"
                    />
                  </dd>
                </div>
              )}
              {contact.phone && (
                <div className="flex items-center gap-3">
                  <PhoneIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                  <dt className="sr-only">{labels.phone}</dt>
                  <dd>
                    <a
                      href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}
                      className={cn(
                        touch,
                        'rounded-sm outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50',
                      )}
                    >
                      {contact.phone}
                    </a>
                  </dd>
                </div>
              )}
              {contact.website && (
                <div className="flex items-center gap-3">
                  <GlobeIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                  <dt className="sr-only">{labels.website}</dt>
                  <dd>
                    <a
                      href={contact.website.href}
                      className={cn(
                        touch,
                        'rounded-sm text-primary outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50',
                      )}
                    >
                      {contact.website.label}
                    </a>
                  </dd>
                </div>
              )}
            </dl>
            {contact.booking && (
              <Button asChild className="mt-5 w-full">
                <a href={contact.booking.href}>
                  <CalendarIcon aria-hidden />
                  {contact.booking.label}
                </a>
              </Button>
            )}
          </aside>
        )}

        <div className="flex min-w-0 flex-col gap-6 @4xl:col-start-1">
          {person.about != null && (
            <Card title={labels.about} id={`${id}-about`}>
              <p className="text-pretty text-muted-foreground">{person.about}</p>
            </Card>
          )}

          {experience.length > 0 && (
            <Card title={labels.experience} id={`${id}-experience`}>
              <ol className="flex flex-col">
                {experience.map((job) => (
                  <li
                    key={`${job.company}-${job.role}`}
                    className="relative grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 pb-6 last:pb-0"
                  >
                    {/* The line from this logo down to the next one. */}
                    <span
                      aria-hidden
                      className="absolute top-11 bottom-1 left-5 w-px bg-border [li:last-child>&]:hidden"
                    />
                    <span className="flex size-10 items-center justify-center overflow-hidden rounded-lg border bg-muted font-semibold">
                      {job.logo ? (
                        <img src={job.logo} alt="" className="size-full object-cover" />
                      ) : (
                        <span aria-hidden>{job.company.charAt(0)}</span>
                      )}
                    </span>
                    <div>
                      <h4 className="font-medium">{job.role}</h4>
                      <p className="text-sm">{job.company}</p>
                      <p className="text-muted-foreground text-sm">
                        {[job.period, job.location].filter(Boolean).join(' · ')}
                      </p>
                      {job.description && (
                        <p className="mt-2 text-muted-foreground text-sm">{job.description}</p>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </Card>
          )}

          {skills.length > 0 && (
            <Card title={labels.skills} id={`${id}-skills`}>
              <ul className="divide-y">
                {skills.map((skill) => {
                  const mine = endorsed.has(skill.name)
                  const count = skill.endorsements + (mine ? 1 : 0)
                  return (
                    <li
                      key={skill.name}
                      className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="font-medium">{skill.name}</p>
                        <p className="mt-1 flex items-center gap-2 text-muted-foreground text-sm">
                          {skill.endorsers && skill.endorsers.length > 0 && (
                            <AvatarGroup
                              items={skill.endorsers}
                              max={3}
                              size="sm"
                              tooltips={false}
                              aria-hidden
                            />
                          )}
                          <ThumbsUpIcon aria-hidden className="size-3.5" />
                          <span aria-live="polite">{labels.endorsements(count)}</span>
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant={mine ? 'secondary' : 'outline'}
                        aria-pressed={mine}
                        aria-label={labels.endorseSkill(skill.name)}
                        onClick={() => toggleEndorse(skill.name)}
                        className="shrink-0 rounded-full"
                      >
                        {mine ? <CheckIcon aria-hidden /> : <PlusIcon aria-hidden />}
                        <span aria-hidden className="hidden @md:inline">
                          {mine ? labels.endorsed : labels.endorse}
                        </span>
                      </Button>
                    </li>
                  )
                })}
              </ul>
            </Card>
          )}

          {recommendations.length > 0 && (
            <Card title={labels.recommendations} id={`${id}-recommendations`}>
              <ul className="grid gap-4 @2xl:grid-cols-2">
                {recommendations.map((rec) => (
                  <li key={rec.name}>
                    <figure className="flex h-full flex-col gap-4 rounded-lg bg-muted/50 p-4">
                      <QuoteIcon aria-hidden className="size-5 text-primary" />
                      <blockquote className="flex-1 text-pretty">{rec.quote}</blockquote>
                      <figcaption className="flex items-center gap-3">
                        <Avatar className="size-9">
                          {rec.image && <AvatarImage src={rec.image} alt="" />}
                          <AvatarFallback>{initials(rec.name)}</AvatarFallback>
                        </Avatar>
                        <span className="min-w-0 text-sm">
                          <span className="block font-medium">{rec.name}</span>
                          <span className="block text-muted-foreground">{rec.relation}</span>
                        </span>
                      </figcaption>
                    </figure>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </section>
  )
}

function Card({ title, id, children }: { title: string; id: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="rounded-xl border bg-card p-6">
      <h3 id={id} className="mb-4 font-semibold text-lg">
        {title}
      </h3>
      {children}
    </section>
  )
}

export { Profile03 }
