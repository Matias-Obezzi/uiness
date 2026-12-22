'use client'

import { EyeIcon } from 'lucide-react'
import type * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export type PresenceStatus = 'online' | 'away'

export interface PresenceUser {
  /** Stable id, passed back by `onFollow`. */
  id: string
  name: string
  /** Any CSS color. Use the same one as their cursor, so the two read as one person. */
  color: string
  /** Picture URL. Initials stand in while it loads or when it fails. */
  src?: string
  /** `away` dims the avatar and turns the dot amber. Default `online`. */
  status?: PresenceStatus
}

export interface PresenceLabels {
  /** Name of the group: how many people are here. */
  group: (count: number) => string
  /** Name of an avatar button. It is a toggle: pressed while you follow that person. */
  follow: (name: string) => string
  online: string
  away: string
  /** Name of the "+N" counter. */
  showMore: (count: number) => string
  /** Heading of the list behind the counter. */
  everyone: string
  /** Shown and announced by `TypingIndicator`. Gets the names in the order they started. */
  typing: (names: string[]) => string
}

export const defaultPresenceLabels: PresenceLabels = {
  group: (count) => (count === 1 ? '1 person here' : `${count} people here`),
  follow: (name) => `Follow ${name}`,
  online: 'Online',
  away: 'Away',
  showMore: (count) => `Show ${count} more`,
  everyone: 'Everyone here',
  typing: (names) =>
    names.length === 1
      ? `${names[0]} is typing…`
      : names.length === 2
        ? `${names[0]} and ${names[1]} are typing…`
        : `${names[0]} and ${names.length - 1} others are typing…`,
}

export interface PresenceProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  /** Who is here, most relevant first. */
  users: PresenceUser[]
  /** Avatars shown before the "+N" counter. Default 4. */
  max?: number
  /** Id of the person you follow, if any. */
  following?: string | null
  /** Makes the avatars toggles: called with the id to follow, or `null` to stop following. */
  onFollow?: (id: string | null) => void
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<PresenceLabels>
}

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')

const dot: Record<PresenceStatus, string> = {
  online: 'bg-emerald-500',
  away: 'bg-amber-400',
}

const touch =
  'pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]'

function Face({
  user,
  following,
  small,
}: {
  user: PresenceUser
  following: boolean
  small?: boolean
}) {
  const status = user.status ?? 'online'
  return (
    <span
      data-following={following || undefined}
      style={{ '--presence-color': user.color } as React.CSSProperties}
      className="relative inline-flex rounded-full"
    >
      {/* Two rings drawn as shadows so they take no room: a gap in the page color, then theirs. */}
      <Avatar
        className={cn(
          small ? 'size-7 text-[11px]' : 'size-8 text-xs',
          'shadow-[0_0_0_2px_var(--presence-ring,var(--background)),0_0_0_4px_var(--presence-color)]',
          'in-data-following:shadow-[0_0_0_2px_var(--presence-ring,var(--background)),0_0_0_4px_var(--presence-color),0_0_0_7px_color-mix(in_oklab,var(--presence-color)_35%,transparent)]',
          status === 'away' && 'grayscale',
        )}
      >
        {user.src && <AvatarImage src={user.src} alt="" />}
        <AvatarFallback className="text-[length:inherit]">{initialsOf(user.name)}</AvatarFallback>
      </Avatar>
      <span
        className={cn(
          'absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full ring-2 ring-(--presence-ring,var(--background))',
          dot[status],
        )}
      />
    </span>
  )
}

/**
 * Who is here: overlapping avatars in each person's color, with a dot for online or away.
 * With `onFollow`, clicking someone follows them and clicking again stops. Past `max`, a "+N"
 * counter opens a list of everyone.
 */
function Presence({
  users,
  max = 4,
  following = null,
  onFollow,
  labels: labelsProp,
  className,
  ...props
}: PresenceProps) {
  const labels = useLabels('presence', defaultPresenceLabels, labelsProp)
  // A "+1" counter takes the room of an avatar, so show the avatar instead.
  const shown = users.length - max === 1 ? users : users.slice(0, max)
  const hidden = users.length - shown.length
  const nameOf = (user: PresenceUser) => `${user.name}, ${labels[user.status ?? 'online']}`

  const toggle = (user: PresenceUser) => onFollow?.(following === user.id ? null : user.id)

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own box model
    <div
      role="group"
      aria-label={labels.group(users.length)}
      data-slot="presence"
      className={cn('isolate flex items-center ps-1', className)}
      {...props}
    >
      {shown.map((user, i) => {
        const isFollowed = following === user.id
        const face = <Face user={user} following={isFollowed} />
        const common = cn(
          'relative z-(--presence-z) inline-flex rounded-full outline-none transition-transform duration-(--duration-fast,150ms) hover:z-[100] hover:-translate-y-0.5 data-following:z-[100] motion-reduce:transition-none motion-reduce:hover:translate-y-0',
          i > 0 && '-ms-1',
        )
        // The first sits on top, so each status dot, bottom right, stays clear of the next face.
        const z = { '--presence-z': shown.length - i } as React.CSSProperties
        return (
          <Tooltip key={user.id}>
            <TooltipTrigger asChild>
              {onFollow ? (
                <button
                  type="button"
                  data-slot="presence-user"
                  data-following={isFollowed || undefined}
                  aria-pressed={isFollowed}
                  aria-label={`${labels.follow(user.name)}, ${labels[user.status ?? 'online']}`}
                  onClick={() => toggle(user)}
                  style={z}
                  className={cn(
                    common,
                    touch,
                    'focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4',
                  )}
                >
                  {face}
                </button>
              ) : (
                <span
                  data-slot="presence-user"
                  role="img"
                  aria-label={nameOf(user)}
                  style={z}
                  className={common}
                >
                  {face}
                </span>
              )}
            </TooltipTrigger>
            <TooltipContent sideOffset={8}>{nameOf(user)}</TooltipContent>
          </Tooltip>
        )
      })}
      {hidden > 0 && (
        <Popover>
          <PopoverTrigger
            data-slot="presence-counter"
            aria-label={labels.showMore(hidden)}
            className={cn(
              touch,
              'relative -ms-1 inline-flex h-8 min-w-8 items-center justify-center rounded-full bg-muted px-1.5 font-medium text-muted-foreground text-xs tabular-nums shadow-[0_0_0_2px_var(--presence-ring,var(--background))] outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-4 data-[state=open]:bg-accent data-[state=open]:text-foreground',
            )}
          >
            +{hidden}
          </PopoverTrigger>
          <PopoverContent align="end" className="w-64 p-0">
            <div className="border-b px-3 py-2 font-medium text-muted-foreground text-xs">
              {labels.everyone}
            </div>
            <ul className="max-h-72 overflow-y-auto p-1">
              {users.map((user) => {
                const isFollowed = following === user.id
                const row = (
                  <>
                    <Face user={user} following={isFollowed} small />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-sm">{user.name}</span>
                      <span className="block text-muted-foreground text-xs">
                        {labels[user.status ?? 'online']}
                      </span>
                    </span>
                    {isFollowed && (
                      <EyeIcon aria-hidden="true" className="size-4 text-muted-foreground" />
                    )}
                  </>
                )
                return (
                  <li key={user.id}>
                    {onFollow ? (
                      <button
                        type="button"
                        aria-pressed={isFollowed}
                        aria-label={`${labels.follow(user.name)}, ${labels[user.status ?? 'online']}`}
                        onClick={() => toggle(user)}
                        className="flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-start outline-none hover:bg-accent focus-visible:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:min-h-11"
                      >
                        {row}
                      </button>
                    ) : (
                      <div className="flex items-center gap-3 px-2 py-1.5">{row}</div>
                    )}
                  </li>
                )
              })}
            </ul>
          </PopoverContent>
        </Popover>
      )}
    </div>
  )
}

export interface TypingIndicatorProps extends React.ComponentProps<'div'> {
  /** Names of the people typing, in the order they started. Nothing shows while it is empty. */
  names: string[]
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<PresenceLabels>
}

/**
 * "Ana and Ben are typing…" with three bouncing dots. It stays in the page while empty, so
 * screen readers hear the line as soon as someone starts.
 */
function TypingIndicator({ names, labels: labelsProp, className, ...props }: TypingIndicatorProps) {
  const labels = useLabels('presence', defaultPresenceLabels, labelsProp)
  return (
    <div
      role="status"
      data-slot="typing-indicator"
      className={cn('flex min-h-5 items-center gap-2 text-muted-foreground text-sm', className)}
      {...props}
    >
      {names.length > 0 && (
        <>
          <span aria-hidden="true" className="flex gap-0.5">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="size-1 rounded-full bg-current animate-[presence-typing_1.2s_ease-in-out_infinite] motion-reduce:animate-none"
                style={{ animationDelay: `${i * 0.15}s` }}
              />
            ))}
          </span>
          <span>{labels.typing(names)}</span>
        </>
      )}
    </div>
  )
}

export { Presence, TypingIndicator }
