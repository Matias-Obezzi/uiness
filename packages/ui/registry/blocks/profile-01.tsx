'use client'

import {
  AwardIcon,
  BuildingIcon,
  CheckIcon,
  GitForkIcon,
  LinkIcon,
  type LucideIcon,
  MapPinIcon,
  RocketIcon,
  StarIcon,
  UserPlusIcon,
  ZapIcon,
} from 'lucide-react'
import * as React from 'react'
import { ActivityHeatmap } from '@/components/ui/activity-heatmap'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { NumberTicker } from '@/components/ui/number-ticker'
import { cn } from '@/lib/utils'

export interface DeveloperPerson {
  name: string
  /** Shown under the name, like `@ines`. */
  handle?: string
  bio?: React.ReactNode
  /** The avatar picture. Without it the initials show. */
  image?: string
}

export interface DeveloperFact {
  icon?: LucideIcon
  label: string
  /** Makes the fact a link, like a website. */
  href?: string
}

export interface DeveloperProject {
  name: string
  description?: string
  href: string
  /** Matched by name against `languages` for its color dot. */
  language?: string
  stars?: number
  forks?: number
  /** A small badge beside the name, like "Public" or "Template". */
  tag?: string
}

export interface DeveloperLanguage {
  name: string
  /** Share of the code, out of 100. */
  percent: number
  /** Any CSS color. Default one of the chart colors. */
  color?: string
}

export interface DeveloperAchievement {
  label: string
  icon: LucideIcon
  /** Said after the label, like "Merged 100 pull requests". */
  description?: string
  /** How many times it was earned. Shown as ×2 and up. */
  count?: number
}

export interface Profile01Labels {
  follow: string
  following: string
  followers: string
  followingCount: string
  achievements: string
  pinned: string
  /** The heading over the heatmap, with the total already formatted by the ticker. */
  contributions: string
  languages: string
  stars: string
  forks: string
}

export interface Profile01Props extends Omit<React.ComponentProps<'section'>, 'children'> {
  person?: DeveloperPerson
  facts?: DeveloperFact[]
  followers?: number
  following?: number
  defaultFollowing?: boolean
  onFollowChange?: (following: boolean) => void
  achievements?: DeveloperAchievement[]
  /** The cards at the top of the main column. */
  pinned?: DeveloperProject[]
  /** Contributions per ISO day, like `{ '2026-12-01': 4 }`. The heatmap ends on the latest day. */
  contributions?: Record<string, number>
  languages?: DeveloperLanguage[]
  locale?: string
  labels?: Partial<Profile01Labels>
}

const defaultLabels: Profile01Labels = {
  follow: 'Follow',
  following: 'Following',
  followers: 'followers',
  followingCount: 'following',
  achievements: 'Achievements',
  pinned: 'Pinned',
  contributions: 'contributions in the last year',
  languages: 'Languages',
  stars: 'stars',
  forks: 'forks',
}

const defaultPerson: DeveloperPerson = {
  name: 'Inés Duarte',
  handle: '@ines',
  bio: 'Builds small, fast tools for people who write. Maintainer of quill and tidy-md.',
}

const defaultFacts: DeveloperFact[] = [
  { icon: BuildingIcon, label: 'Fieldnote Labs' },
  { icon: MapPinIcon, label: 'Lisbon, Portugal' },
  { icon: LinkIcon, label: 'ines.dev', href: '#' },
]

const defaultAchievements: DeveloperAchievement[] = [
  { label: 'Pull Shark', icon: ZapIcon, description: 'Merged 100 pull requests', count: 3 },
  { label: 'Starstruck', icon: StarIcon, description: 'A project reached 1,000 stars' },
  { label: 'Launch day', icon: RocketIcon, description: 'Shipped a first release' },
  { label: 'Mentor', icon: AwardIcon, description: 'Reviewed 50 first contributions' },
]

const defaultPinned: DeveloperProject[] = [
  {
    name: 'quill',
    description: 'A distraction-free Markdown editor that saves as you type.',
    href: '#',
    language: 'TypeScript',
    stars: 2481,
    forks: 132,
    tag: 'Public',
  },
  {
    name: 'tidy-md',
    description: 'Formats Markdown the same way every time, in 3 ms.',
    href: '#',
    language: 'Rust',
    stars: 918,
    forks: 41,
    tag: 'Public',
  },
  {
    name: 'inkwell',
    description: 'Fonts and spacing presets for long-form reading on the web.',
    href: '#',
    language: 'CSS',
    stars: 377,
    forks: 18,
    tag: 'Template',
  },
  {
    name: 'dotfiles',
    description: 'Shell, editor and terminal settings, kept boring on purpose.',
    href: '#',
    language: 'Shell',
    stars: 64,
    forks: 9,
    tag: 'Public',
  },
]

const defaultLanguages: DeveloperLanguage[] = [
  { name: 'TypeScript', percent: 48.2 },
  { name: 'Rust', percent: 27.5 },
  { name: 'CSS', percent: 12.1 },
  { name: 'Shell', percent: 7.4 },
  { name: 'Other', percent: 4.8 },
]

/** A year of made-up but steady activity, the same on the server and in the browser. */
function demoContributions() {
  const out: Record<string, number> = {}
  const end = Date.UTC(2026, 11, 19)
  let seed = 7
  for (let i = 0; i < 365; i++) {
    seed = (seed * 16807) % 2147483647
    const day = new Date(end - i * 86400000)
    const weekend = day.getUTCDay() % 6 === 0
    const value = Math.floor((seed % 100) / (weekend ? 30 : 12))
    if (value > 0) out[day.toISOString().slice(0, 10)] = value
  }
  return out
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')

const chartColor = (i: number) => `var(--chart-${(i % 5) + 1})`

/**
 * A developer's profile page: avatar, bio, facts and a Follow button in a side column, then
 * pinned projects as cards, a year of contributions as a heatmap with a total that counts up,
 * a stacked bar of the languages they write, and the achievements they earned. The side
 * column moves above the rest when the container is narrow.
 */
function Profile01({
  person = defaultPerson,
  facts = defaultFacts,
  followers = 1284,
  following = 87,
  defaultFollowing = false,
  onFollowChange,
  achievements = defaultAchievements,
  pinned = defaultPinned,
  contributions,
  languages = defaultLanguages,
  locale,
  labels: labelsProp,
  className,
  ...props
}: Profile01Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [isFollowing, setFollowing] = React.useState(defaultFollowing)
  const days = React.useMemo(() => contributions ?? demoContributions(), [contributions])
  const keys = Object.keys(days).sort()
  const total = Object.values(days).reduce((sum, n) => sum + n, 0)
  const format = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 })
  const followerCount = followers - (defaultFollowing ? 1 : 0) + (isFollowing ? 1 : 0)
  const colorOf = (name?: string) => {
    const i = languages.findIndex((l) => l.name === name)
    return i < 0 ? undefined : (languages[i]?.color ?? chartColor(i))
  }

  return (
    <section
      data-slot="block-profile-01"
      aria-labelledby={`${id}-name`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-10 @xl:px-6 @4xl:grid-cols-[16rem_minmax(0,1fr)] @4xl:gap-10">
        <aside className="flex flex-col gap-4">
          <div className="flex items-center gap-4 @4xl:flex-col @4xl:items-start">
            <Avatar className="size-20 shrink-0 ring-1 ring-border @4xl:size-64">
              {person.image && <AvatarImage src={person.image} alt="" />}
              <AvatarFallback className="bg-linear-to-br from-primary to-primary/60 font-semibold text-2xl text-primary-foreground @4xl:text-6xl">
                {initials(person.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <h2 id={`${id}-name`} className="text-heading">
                {person.name}
              </h2>
              {person.handle && <p className="text-lg text-muted-foreground">{person.handle}</p>}
            </div>
          </div>
          {person.bio != null && <p className="text-pretty">{person.bio}</p>}
          <Button
            variant={isFollowing ? 'secondary' : 'outline'}
            aria-pressed={isFollowing}
            onClick={() => {
              setFollowing(!isFollowing)
              onFollowChange?.(!isFollowing)
            }}
            className="w-full @xl:w-fit @4xl:w-full"
          >
            {isFollowing ? <CheckIcon aria-hidden /> : <UserPlusIcon aria-hidden />}
            {isFollowing ? labels.following : labels.follow}
          </Button>
          <dl className="flex gap-4 text-sm">
            <div className="flex items-baseline gap-1">
              <dt className="text-muted-foreground">{labels.followers}</dt>
              <dd className="order-first font-semibold tabular-nums">
                {format.format(followerCount)}
              </dd>
            </div>
            <div className="flex items-baseline gap-1">
              <dt className="text-muted-foreground">{labels.followingCount}</dt>
              <dd className="order-first font-semibold tabular-nums">{format.format(following)}</dd>
            </div>
          </dl>
          {facts.length > 0 && (
            <ul className="flex flex-col gap-2 text-muted-foreground text-sm">
              {facts.map(({ icon: Icon, label, href }) => (
                <li key={label} className="flex items-center gap-2">
                  {Icon && <Icon aria-hidden className="size-4 shrink-0" />}
                  {href ? (
                    <a
                      href={href}
                      className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] rounded-sm text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                      {label}
                    </a>
                  ) : (
                    label
                  )}
                </li>
              ))}
            </ul>
          )}
          {achievements.length > 0 && (
            <div className="border-t pt-4">
              <h3 id={`${id}-achievements`} className="font-semibold text-sm">
                {labels.achievements}
              </h3>
              <ul aria-labelledby={`${id}-achievements`} className="mt-3 flex flex-wrap gap-2">
                {achievements.map(({ label, icon: Icon, description, count }) => (
                  <li key={label} title={description} className="relative">
                    <span className="flex size-14 items-center justify-center rounded-full bg-linear-to-br from-primary/25 to-primary/5 ring-1 ring-primary/30">
                      <Icon aria-hidden className="size-6 text-primary" />
                    </span>
                    <span className="sr-only">
                      {description ? `${label}: ${description}` : label}
                      {count && count > 1 ? `, ×${count}` : ''}
                    </span>
                    {count && count > 1 ? (
                      <span
                        aria-hidden
                        className="absolute -right-1 -bottom-1 rounded-full bg-foreground px-1.5 font-medium text-[10px] text-background tabular-nums"
                      >
                        ×{count}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>

        <div className="flex min-w-0 flex-col gap-8">
          {pinned.length > 0 && (
            <div>
              <h3 id={`${id}-pinned`} className="font-semibold">
                {labels.pinned}
              </h3>
              <ul aria-labelledby={`${id}-pinned`} className="mt-3 grid gap-3 @2xl:grid-cols-2">
                {pinned.map((project) => {
                  const color = colorOf(project.language)
                  return (
                    <li
                      key={project.name}
                      className="relative flex flex-col gap-2 rounded-xl border bg-card p-4 transition-colors focus-within:ring-[3px] focus-within:ring-ring/50 hover:border-foreground/20"
                    >
                      <div className="flex items-center gap-2">
                        <a
                          href={project.href}
                          className="truncate font-semibold text-primary outline-none after:absolute after:inset-0 after:rounded-xl hover:underline"
                        >
                          {project.name}
                        </a>
                        {project.tag && (
                          <Badge variant="outline" className="rounded-full">
                            {project.tag}
                          </Badge>
                        )}
                      </div>
                      {project.description && (
                        <p className="flex-1 text-muted-foreground text-sm">
                          {project.description}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-4 text-muted-foreground text-xs">
                        {project.language && (
                          <span className="flex items-center gap-1.5">
                            <span
                              aria-hidden
                              className="size-2.5 rounded-full bg-muted-foreground"
                              style={color ? { background: color } : undefined}
                            />
                            {project.language}
                          </span>
                        )}
                        {project.stars !== undefined && (
                          <span className="flex items-center gap-1">
                            <StarIcon aria-hidden className="size-3.5" />
                            {format.format(project.stars)}
                            <span className="sr-only">{labels.stars}</span>
                          </span>
                        )}
                        {project.forks !== undefined && (
                          <span className="flex items-center gap-1">
                            <GitForkIcon aria-hidden className="size-3.5" />
                            {format.format(project.forks)}
                            <span className="sr-only">{labels.forks}</span>
                          </span>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}

          <div>
            <h3 className="font-semibold">
              <NumberTicker value={total} locale={locale} /> {labels.contributions}
            </h3>
            <div className="mt-3 rounded-xl border p-4">
              <ActivityHeatmap
                data={days}
                startDate={keys[0]}
                endDate={keys[keys.length - 1]}
                locale={locale}
                color="var(--primary)"
              />
            </div>
          </div>

          {languages.length > 0 && (
            <div>
              <h3 id={`${id}-languages`} className="font-semibold">
                {labels.languages}
              </h3>
              <div
                aria-hidden
                className="mt-3 flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-muted"
              >
                {languages.map((language, i) => (
                  <span
                    key={language.name}
                    className="h-full first:rounded-l-full last:rounded-r-full"
                    style={{
                      width: `${language.percent}%`,
                      background: language.color ?? chartColor(i),
                    }}
                  />
                ))}
              </div>
              <ul
                aria-labelledby={`${id}-languages`}
                className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm"
              >
                {languages.map((language, i) => (
                  <li key={language.name} className="flex items-center gap-1.5">
                    <span
                      aria-hidden
                      className="size-2.5 rounded-full"
                      style={{ background: language.color ?? chartColor(i) }}
                    />
                    <span className="font-medium">{language.name}</span>
                    <span className="text-muted-foreground tabular-nums">
                      {language.percent.toLocaleString(locale, { maximumFractionDigits: 1 })}%
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export { Profile01 }
