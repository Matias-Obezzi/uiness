'use client'

import {
  BadgeCheckIcon,
  CheckIcon,
  Grid3x3Icon,
  HeartIcon,
  LinkIcon,
  type LucideIcon,
  MessageCircleIcon,
  PlayIcon,
  SquareUserIcon,
} from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { AvatarGroup, type AvatarGroupItem } from '@/components/ui/avatar-group'
import { Button } from '@/components/ui/button'
import { Odometer } from '@/components/ui/odometer'
import { Stories, type StoryGroup } from '@/components/ui/stories'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

export interface CreatorPerson {
  name: string
  /** Shown above the name, like `ines.makes`. */
  handle?: string
  /** A short line under the name, like "Ceramic artist". */
  category?: string
  bio?: React.ReactNode
  /** The avatar picture. Without it the initials show. */
  image?: string
  verified?: boolean
  /** A link under the bio. */
  link?: { label: string; href: string }
}

export interface CreatorPost {
  id: string
  src: string
  alt: string
  href?: string
  likes?: number
  comments?: number
  /** Plays of a video. Shows a play mark instead of the likes. */
  views?: number
}

export interface CreatorTab {
  id: string
  label: string
  icon?: LucideIcon
  posts: CreatorPost[]
  /** `portrait` makes the tiles 9:16, for short videos. Default `square`. */
  shape?: 'square' | 'portrait'
}

export interface Profile02Labels {
  follow: string
  following: string
  message: string
  posts: string
  followers: string
  followingCount: string
  verified: string
  tabs: string
  /** The line beside the faces of people you know who follow them. */
  followedBy: (names: string[], others: number) => string
  likes: string
  comments: string
  views: string
  empty: string
}

export interface Profile02Props extends Omit<React.ComponentProps<'section'>, 'children'> {
  person?: CreatorPerson
  posts?: number
  followers?: number
  following?: number
  defaultFollowing?: boolean
  onFollowChange?: (following: boolean) => void
  onMessage?: () => void
  /** People you follow who follow them. `[]` hides the line. */
  mutuals?: AvatarGroupItem[]
  /** How many mutuals there are in all, when `mutuals` is only the first few. */
  mutualsTotal?: number
  /** Saved stories in round covers under the header. `[]` hides the row. */
  highlights?: StoryGroup[]
  tabs?: CreatorTab[]
  defaultTab?: string
  locale?: string
  labels?: Partial<Profile02Labels>
}

const defaultLabels: Profile02Labels = {
  follow: 'Follow',
  following: 'Following',
  message: 'Message',
  posts: 'posts',
  followers: 'followers',
  followingCount: 'following',
  verified: 'Verified',
  tabs: 'Profile content',
  followedBy: (names, others) =>
    `Followed by ${names.join(', ')}${others > 0 ? ` and ${others} others` : ''}`,
  likes: 'likes',
  comments: 'comments',
  views: 'plays',
  empty: 'Nothing here yet.',
}

const defaultPerson: CreatorPerson = {
  name: 'Inés Duarte',
  handle: 'ines.makes',
  category: 'Ceramic artist',
  bio: 'Wheel-thrown stoneware from a tiny studio by the sea. New batch every first Sunday.',
  verified: true,
  link: { label: 'shop.ines.studio', href: '#' },
}

const photos = Array.from({ length: 6 }, (_, i) => `/img/gallery-${i + 1}.png`)
const thumbs = Array.from({ length: 6 }, (_, i) => `/img/gallery-${i + 1}-tiny.png`)
const pick = (i: number) => photos[i % photos.length] as string

const defaultHighlights: StoryGroup[] = ['Studio', 'Kiln day', 'Glazes', 'Markets', 'Q&A'].map(
  (name, i) => ({
    id: name,
    name,
    avatar: thumbs[i % thumbs.length],
    stories: [0, 1].map((n) => ({
      id: `${name}-${n}`,
      src: pick(i + n),
      alt: `${name}, part ${n + 1}`,
    })),
  }),
)

const defaultTabs: CreatorTab[] = [
  {
    id: 'posts',
    label: 'Posts',
    icon: Grid3x3Icon,
    posts: Array.from({ length: 9 }, (_, i) => ({
      id: `p${i}`,
      src: pick(i),
      alt: `Stoneware piece ${i + 1}`,
      likes: 3120 - i * 211,
      comments: 84 - i * 7,
    })),
  },
  {
    id: 'reels',
    label: 'Reels',
    icon: PlayIcon,
    shape: 'portrait',
    posts: Array.from({ length: 6 }, (_, i) => ({
      id: `r${i}`,
      src: pick(i + 2),
      alt: `Throwing a bowl, video ${i + 1}`,
      views: 48200 - i * 5300,
    })),
  },
  {
    id: 'tagged',
    label: 'Tagged',
    icon: SquareUserIcon,
    posts: Array.from({ length: 3 }, (_, i) => ({
      id: `t${i}`,
      src: pick(i + 4),
      alt: `A customer's table with a mug, photo ${i + 1}`,
      likes: 412 - i * 90,
      comments: 12 - i * 3,
    })),
  },
]

const defaultMutuals: AvatarGroupItem[] = [
  { name: 'Ana Ruiz', src: '/img/gallery-1-tiny.png' },
  { name: 'Tom Becker', src: '/img/gallery-2-tiny.png' },
  { name: 'Sara Okafor', src: '/img/gallery-4-tiny.png' },
]

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')

/**
 * A creator's profile, the way social apps lay one out: the avatar beside the counts, a Follow
 * button whose follower count rolls, faces of people you know who follow them, a row of saved
 * highlights that open full screen, and tabs of posts, short videos and tagged photos in a tight
 * grid. Each tile shows its likes and comments while pointed at or focused.
 */
function Profile02({
  person = defaultPerson,
  posts = 412,
  followers = 48210,
  following = 301,
  defaultFollowing = false,
  onFollowChange,
  onMessage,
  mutuals = defaultMutuals,
  mutualsTotal = 18,
  highlights = defaultHighlights,
  tabs = defaultTabs,
  defaultTab,
  locale,
  labels: labelsProp,
  className,
  ...props
}: Profile02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [isFollowing, setFollowing] = React.useState(defaultFollowing)
  const followerCount = followers - (defaultFollowing ? 1 : 0) + (isFollowing ? 1 : 0)
  const format = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 })
  const shown = mutuals.slice(0, 2).map((m) => m.name)
  const others = Math.max(mutualsTotal, mutuals.length) - shown.length

  const stats = [
    { label: labels.posts, value: <>{format.format(posts)}</> },
    {
      label: labels.followers,
      value: (
        <Odometer
          value={followerCount}
          locale={locale}
          format={{ notation: followerCount >= 10000 ? 'compact' : 'standard' }}
          duration={600}
        />
      ),
    },
    { label: labels.followingCount, value: <>{format.format(following)}</> },
  ]

  return (
    <section
      data-slot="block-profile-02"
      aria-labelledby={`${id}-name`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-4xl px-4 py-8 @xl:px-6">
        <header className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-5 gap-y-4 @2xl:grid-cols-[auto_auto_minmax(0,1fr)] @2xl:gap-x-6">
          <span className="rounded-full @2xl:me-6 bg-linear-to-tr from-amber-400 via-rose-500 to-fuchsia-600 p-[3px] @2xl:row-span-3">
            <Avatar className="size-20 border-4 border-background @2xl:size-36">
              {person.image && <AvatarImage src={person.image} alt="" />}
              <AvatarFallback className="bg-linear-to-br from-primary to-primary/60 font-semibold text-2xl text-primary-foreground @2xl:text-5xl">
                {initials(person.name)}
              </AvatarFallback>
            </Avatar>
          </span>

          <div className="flex min-w-0 items-center gap-1.5">
            <p className="truncate text-xl">{person.handle ?? person.name}</p>
            {person.verified && (
              <BadgeCheckIcon
                role="img"
                aria-label={labels.verified}
                className="size-5 shrink-0 fill-sky-500 text-white"
              />
            )}
          </div>

          <div className="col-span-2 row-start-4 grid grid-cols-2 gap-2 @2xl:col-span-1 @2xl:col-start-3 @2xl:row-start-1 @2xl:flex">
            <Button
              size="sm"
              aria-pressed={isFollowing}
              variant={isFollowing ? 'secondary' : 'default'}
              onClick={() => {
                setFollowing(!isFollowing)
                onFollowChange?.(!isFollowing)
              }}
              className="min-w-24"
            >
              {isFollowing && <CheckIcon aria-hidden />}
              {isFollowing ? labels.following : labels.follow}
            </Button>
            <Button size="sm" variant="secondary" onClick={onMessage}>
              {labels.message}
            </Button>
          </div>

          <dl className="col-span-2 grid grid-cols-3 border-y py-3 text-center @2xl:col-start-2 @2xl:flex @2xl:gap-10 @2xl:border-0 @2xl:py-0 @2xl:text-left">
            {stats.map((stat) => (
              <div key={stat.label} className="flex flex-col @2xl:flex-row @2xl:gap-1.5">
                <dt className="text-muted-foreground text-sm @2xl:text-base">{stat.label}</dt>
                <dd className="order-first font-semibold tabular-nums">{stat.value}</dd>
              </div>
            ))}
          </dl>

          <div className="col-span-2 text-sm @2xl:col-start-2">
            <h2 id={`${id}-name`} className="font-semibold">
              {person.name}
            </h2>
            {person.category && <p className="text-muted-foreground">{person.category}</p>}
            {person.bio != null && <p className="mt-1 max-w-prose text-pretty">{person.bio}</p>}
            {person.link && (
              <a
                href={person.link.href}
                className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] mt-1 inline-flex items-center gap-1 rounded-sm font-medium text-primary outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <LinkIcon aria-hidden className="size-3.5" />
                {person.link.label}
              </a>
            )}
            {mutuals.length > 0 && (
              <div className="mt-3 flex items-center gap-2 text-muted-foreground">
                <AvatarGroup items={mutuals} max={3} size="sm" tooltips={false} aria-hidden />
                <p>{labels.followedBy(shown, others)}</p>
              </div>
            )}
          </div>
        </header>

        {highlights.length > 0 && <Stories groups={highlights} className="mt-6 @2xl:mt-10" />}

        <Tabs defaultValue={defaultTab ?? tabs[0]?.id} className="mt-6 gap-0">
          <TabsList
            aria-label={labels.tabs}
            className="h-auto w-full justify-center gap-6 rounded-none border-t bg-transparent p-0 @2xl:gap-12"
          >
            {tabs.map(({ id: tabId, label, icon: Icon }) => (
              <TabsTrigger
                key={tabId}
                value={tabId}
                className="-mt-px h-12 flex-none rounded-none border-0 border-transparent border-t px-1 text-muted-foreground text-xs uppercase tracking-wider shadow-none data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none dark:data-[state=active]:border-foreground dark:data-[state=active]:bg-transparent"
              >
                {Icon && <Icon aria-hidden />}
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
          {tabs.map((tab) => (
            <TabsContent key={tab.id} value={tab.id}>
              {tab.posts.length === 0 ? (
                <p className="py-16 text-center text-muted-foreground">{labels.empty}</p>
              ) : (
                <ul className="grid grid-cols-3 gap-0.5 @2xl:gap-1">
                  {tab.posts.map((post) => (
                    <li key={post.id}>
                      <PostTile post={post} shape={tab.shape} labels={labels} format={format} />
                    </li>
                  ))}
                </ul>
              )}
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </section>
  )
}

function PostTile({
  post,
  shape = 'square',
  labels,
  format,
}: {
  post: CreatorPost
  shape?: 'square' | 'portrait'
  labels: Profile02Labels
  format: Intl.NumberFormat
}) {
  const counts = [
    post.views !== undefined && { icon: PlayIcon, value: post.views, label: labels.views },
    post.views === undefined &&
      post.likes !== undefined && { icon: HeartIcon, value: post.likes, label: labels.likes },
    post.comments !== undefined && {
      icon: MessageCircleIcon,
      value: post.comments,
      label: labels.comments,
    },
  ].filter((c) => c !== false)
  const summary = counts.map((c) => `${format.format(c.value)} ${c.label}`).join(', ')
  return (
    <a
      href={post.href ?? '#'}
      aria-label={summary ? `${post.alt}, ${summary}` : post.alt}
      className={cn(
        'group relative block overflow-hidden bg-muted outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset',
        shape === 'portrait' ? 'aspect-[9/16]' : 'aspect-square',
      )}
    >
      <img
        src={post.src}
        alt=""
        loading="lazy"
        className="size-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
      />
      {post.views !== undefined && (
        <span
          aria-hidden
          className="absolute bottom-2 left-2 flex items-center gap-1 font-semibold text-white text-xs drop-shadow"
        >
          <PlayIcon className="size-3.5 fill-current" />
          {format.format(post.views)}
        </span>
      )}
      {counts.length > 0 && (
        <span
          aria-hidden
          className="absolute inset-0 flex items-center justify-center gap-5 bg-black/40 font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
        >
          {counts.map(({ icon: Icon, value, label }) => (
            <span key={label} className="flex items-center gap-1.5">
              <Icon className="size-5 fill-current" />
              {format.format(value)}
            </span>
          ))}
        </span>
      )}
    </a>
  )
}

export { Profile02 }
