'use client'

import {
  BadgeCheckIcon,
  CalendarDaysIcon,
  CheckIcon,
  LinkIcon,
  type LucideIcon,
  MailIcon,
  MapPinIcon,
  UserPlusIcon,
} from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Odometer } from '@/components/ui/odometer'
import { ScrollFade } from '@/components/ui/scroll-fade'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface ProfileHeaderPerson {
  name: string
  /** Shown under the name, like `@ines`. */
  handle?: string
  bio?: React.ReactNode
  /** The avatar picture. Without it the initials show. */
  image?: string
  verified?: boolean
}

export interface ProfileHeaderFact {
  icon?: LucideIcon
  label: string
  /** Makes the fact a link, like a website. */
  href?: string
}

export interface ProfileHeaderAction {
  label: string
  icon?: LucideIcon
  href?: string
  onClick?: () => void
}

export interface PageHeader02Labels {
  follow: string
  following: string
  followers: string
  verified: string
  tabs: string
}

export interface PageHeader02Props
  extends Omit<React.ComponentProps<'section'>, 'title' | 'children'> {
  person?: ProfileHeaderPerson
  /** The wide picture behind the top. `null` leaves a soft gradient instead. */
  cover?: { src: string; alt: string } | null
  facts?: ProfileHeaderFact[]
  /** The follower count. Following adds one, and the number rolls. */
  followers?: number
  /** More numbers beside the followers, like posts or following. */
  stats?: { label: string; value: number }[]
  defaultFollowing?: boolean
  onFollowChange?: (following: boolean) => void
  /** Buttons beside Follow. */
  actions?: ProfileHeaderAction[]
  tabs?: { id: string; label: string; count?: number }[]
  value?: string
  defaultValue?: string
  onValueChange?: (tab: string) => void
  /** Gives the block a scroll box of this height, so the cover can drift. `null` uses the page. */
  height?: string | null
  /** Distance from the top where the tab bar sticks, for pages with a fixed navbar. */
  stickyOffset?: number
  locale?: string
  labels?: Partial<PageHeader02Labels>
  /** What sits under the tabs. A function gets the open tab. */
  children?: React.ReactNode | ((context: { tab: string }) => React.ReactNode)
}

const defaultLabels: PageHeader02Labels = {
  follow: 'Follow',
  following: 'Following',
  followers: 'followers',
  verified: 'Verified',
  tabs: 'Profile sections',
}

const defaultPerson: ProfileHeaderPerson = {
  name: 'Inés Duarte',
  handle: '@ines',
  bio: 'Landscape photographer and type nerd. Shooting coastlines at the wrong hour since 2014.',
  verified: true,
}

const defaultFacts: ProfileHeaderFact[] = [
  { icon: MapPinIcon, label: 'Lisbon, Portugal' },
  { icon: LinkIcon, label: 'ines.photo', href: '#' },
  { icon: CalendarDaysIcon, label: 'Joined March 2019' },
]

const defaultTabs = [
  { id: 'photos', label: 'Photos', count: 214 },
  { id: 'collections', label: 'Collections', count: 12 },
  { id: 'likes', label: 'Likes' },
  { id: 'stats', label: 'Stats' },
  { id: 'about', label: 'About' },
]

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')

/**
 * A profile header: a wide cover that drifts slower than the page as you scroll, an avatar
 * that overlaps its bottom edge, the name, a bio, facts and counts, and a Follow button whose
 * count rolls. Under it, a tab bar that sticks, scrolls sideways with faded edges when the tabs
 * do not fit, and slides its underline to the tab you pick.
 */
function PageHeader02({
  person = defaultPerson,
  cover = { src: '/img/photos/ridges.jpg', alt: 'Snowy granite peaks under a grey sky' },
  facts = defaultFacts,
  followers = 12840,
  stats = [
    { label: 'following', value: 318 },
    { label: 'photos', value: 214 },
  ],
  defaultFollowing = false,
  onFollowChange,
  actions = [{ label: 'Message', icon: MailIcon }],
  tabs = defaultTabs,
  value: valueProp,
  defaultValue,
  onValueChange,
  height = '40rem',
  stickyOffset = 0,
  locale,
  labels: labelsProp,
  children,
  className,
  style,
  ...props
}: PageHeader02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const panelId = React.useId()
  const reduced = useReducedMotion()
  const scrollRef = React.useRef<HTMLElement>(null)
  const coverRef = React.useRef<HTMLImageElement>(null)
  const listRef = React.useRef<HTMLDivElement>(null)
  const indicatorRef = React.useRef<HTMLSpanElement>(null)
  const [following, setFollowing] = React.useState(defaultFollowing)
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue ?? tabs[0]?.id ?? '')
  const tab = valueProp ?? uncontrolled
  const setTab = (next: string) => {
    if (valueProp === undefined) setUncontrolled(next)
    onValueChange?.(next)
  }
  const followerCount = followers - (defaultFollowing ? 1 : 0) + (following ? 1 : 0)
  const format = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 })

  // The cover moves at under half the scroll speed, written straight to the element so
  // scrolling never re-renders. It stops once the cover is out of sight.
  React.useEffect(() => {
    const img = coverRef.current
    const box = scrollRef.current
    if (!img || !box || reduced) return
    const scroller: HTMLElement | Window = height ? box : window
    let frame = 0
    const update = () => {
      frame = 0
      const scrolled = height ? box.scrollTop : -box.getBoundingClientRect().top
      const shift = Math.min(Math.max(scrolled, 0), img.offsetHeight) * 0.4
      img.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0)`
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    scroller.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      scroller.removeEventListener('scroll', onScroll)
      img.style.transform = ''
    }
  }, [height, reduced])

  // The underline is one element that slides between tabs, so it is measured, not rendered
  // per tab. It follows the open tab and any change in the tabs' widths.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the open tab is read from the DOM, so a new tab must re-run it
  React.useLayoutEffect(() => {
    const list = listRef.current
    const indicator = indicatorRef.current
    if (!list || !indicator) return
    const place = () => {
      const active = list.querySelector<HTMLElement>('[data-state=active]')
      indicator.style.opacity = active ? '1' : '0'
      if (!active) return
      indicator.style.width = `${active.offsetWidth - 16}px`
      indicator.style.transform = `translateX(${active.offsetLeft + 8}px)`
    }
    place()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(place)
    observer.observe(list)
    return () => observer.disconnect()
  }, [tab])

  const body =
    typeof children === 'function' ? (
      children({ tab })
    ) : children === undefined ? (
      <DemoContent tab={tab} />
    ) : (
      children
    )

  return (
    <section
      ref={scrollRef}
      data-slot="block-page-header-02"
      aria-labelledby={headingId}
      className={cn(
        '@container relative w-full',
        height && 'overflow-y-auto overscroll-contain',
        className,
      )}
      style={height ? { height, ...style } : style}
      {...props}
    >
      <div className="relative h-40 overflow-hidden bg-linear-to-br from-primary/30 via-primary/10 to-muted @2xl:h-56 @5xl:h-64">
        {cover && (
          <img
            ref={coverRef}
            src={cover.src}
            alt={cover.alt}
            className="absolute inset-0 size-full scale-108 object-cover will-change-transform"
          />
        )}
        <div
          aria-hidden
          className="absolute inset-0 bg-linear-to-t from-background/60 via-transparent to-transparent"
        />
      </div>

      <header className="relative mx-auto max-w-5xl px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <Avatar className="-mt-12 size-24 shrink-0 shadow-lg ring-4 ring-background @2xl:-mt-16 @2xl:size-32">
            {person.image && <AvatarImage src={person.image} alt="" />}
            <AvatarFallback className="bg-linear-to-br from-primary to-primary/60 font-semibold text-2xl text-primary-foreground @2xl:text-4xl">
              {initials(person.name)}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-wrap items-center gap-2">
            {actions.map(({ label, icon: Icon, href, onClick }) =>
              href ? (
                <Button key={label} asChild variant="outline">
                  <a href={href}>
                    {Icon && <Icon aria-hidden />}
                    {label}
                  </a>
                </Button>
              ) : (
                <Button key={label} variant="outline" onClick={onClick}>
                  {Icon && <Icon aria-hidden />}
                  {label}
                </Button>
              ),
            )}
            <Button
              aria-pressed={following}
              variant={following ? 'secondary' : 'default'}
              onClick={() => {
                setFollowing(!following)
                onFollowChange?.(!following)
              }}
              className="min-w-28"
            >
              {following ? <CheckIcon aria-hidden /> : <UserPlusIcon aria-hidden />}
              {following ? labels.following : labels.follow}
            </Button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <h1 id={headingId} className="text-title">
            {person.name}
          </h1>
          {person.verified && (
            <BadgeCheckIcon
              role="img"
              aria-label={labels.verified}
              className="size-6 fill-primary text-primary-foreground"
            />
          )}
        </div>
        {person.handle && <p className="text-muted-foreground">{person.handle}</p>}
        {person.bio != null && <p className="mt-3 max-w-2xl text-pretty">{person.bio}</p>}

        {facts.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-muted-foreground text-sm">
            {facts.map(({ icon: Icon, label, href }) => (
              <li key={label} className="flex items-center gap-1.5">
                {Icon && <Icon aria-hidden className="size-4" />}
                {href ? (
                  <a
                    href={href}
                    className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] rounded-sm text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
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

        <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm">
          <div className="flex items-baseline gap-1.5">
            <dt className="text-muted-foreground">{labels.followers}</dt>
            <dd className="order-first font-semibold tabular-nums">
              <Odometer value={followerCount} locale={locale} duration={600} />
            </dd>
          </div>
          {stats.map((stat) => (
            <div key={stat.label} className="flex items-baseline gap-1.5">
              <dt className="text-muted-foreground">{stat.label}</dt>
              <dd className="order-first font-semibold tabular-nums">
                {format.format(stat.value)}
              </dd>
            </div>
          ))}
        </dl>
      </header>

      <div
        data-slot="page-header-bar"
        className="sticky z-(--z-sticky,40) mt-6 border-b bg-background/85 backdrop-blur-md"
        style={{ top: stickyOffset }}
      >
        <Tabs value={tab} onValueChange={setTab} className="mx-auto max-w-5xl gap-0 px-3">
          <ScrollFade asChild orientation="horizontal" hideScrollbar size={32}>
            <TabsList
              ref={listRef}
              aria-label={labels.tabs}
              className="relative h-auto w-full justify-start gap-1 overflow-x-auto overflow-y-hidden rounded-none bg-transparent p-0"
            >
              {tabs.map(({ id, label, count }) => (
                <TabsTrigger
                  key={id}
                  value={id}
                  aria-controls={panelId}
                  onFocus={(event) =>
                    event.currentTarget.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
                  }
                  className="h-12 flex-none rounded-none border-0 px-3 text-muted-foreground shadow-none hover:text-foreground data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none dark:data-[state=active]:border-0 dark:data-[state=active]:bg-transparent"
                >
                  {label}
                  {count !== undefined && (
                    <span className="font-normal text-muted-foreground tabular-nums">
                      {format.format(count)}
                    </span>
                  )}
                </TabsTrigger>
              ))}
              <span
                ref={indicatorRef}
                aria-hidden
                data-slot="page-header-indicator"
                className="pointer-events-none absolute bottom-0 left-0 h-0.5 rounded-full bg-foreground opacity-0 transition-[transform,width] duration-(--duration-slow,300ms) ease-(--easing-emphasized,ease-out) motion-reduce:transition-none"
              />
            </TabsList>
          </ScrollFade>
        </Tabs>
      </div>

      <div
        id={panelId}
        role="tabpanel"
        aria-label={tabs.find((t) => t.id === tab)?.label}
        className="mx-auto max-w-5xl px-6 py-8"
      >
        {body}
      </div>
    </section>
  )
}

const demoPhotos = ['/img/gallery-1.png', '/img/gallery-2.png', '/img/gallery-5.png']

/** Something to scroll through in the preview, so the cover has room to drift. */
function DemoContent({ tab }: { tab: string }) {
  if (tab !== 'photos') {
    return (
      <div className="grid gap-3 @2xl:grid-cols-2">
        {Array.from({ length: 6 }, (_, i) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: placeholders without identity
            key={i}
            className="flex flex-col gap-2.5 rounded-xl border bg-card p-4"
          >
            <span className="h-3 w-2/5 rounded-full bg-muted" />
            <span className="h-2.5 w-full rounded-full bg-muted/70" />
            <span className="h-2.5 w-4/5 rounded-full bg-muted/70" />
          </div>
        ))}
      </div>
    )
  }
  return (
    <ul className="grid grid-cols-2 gap-2 @2xl:grid-cols-3">
      {Array.from({ length: 9 }, (_, i) => (
        <li
          // biome-ignore lint/suspicious/noArrayIndexKey: placeholders without identity
          key={i}
          className="aspect-square overflow-hidden rounded-lg bg-muted"
        >
          <img src={demoPhotos[i % demoPhotos.length]} alt="" className="size-full object-cover" />
        </li>
      ))}
    </ul>
  )
}

export { PageHeader02 }
