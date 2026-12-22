'use client'

import {
  CameraIcon,
  CompassIcon,
  FileTextIcon,
  HomeIcon,
  InboxIcon,
  type LucideIcon,
  MicIcon,
  PlusIcon,
  UserIcon,
} from 'lucide-react'
import * as React from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'

export interface NavbarTab {
  label: string
  href: string
  icon: LucideIcon
  /** Marks the tab as the page you are on. */
  current?: boolean
  /** A count on the icon, like unread messages. Hidden at 0. */
  badge?: number
}

export interface NavbarActionItem {
  label: string
  href: string
  icon?: LucideIcon
}

/** The raised button in the middle. With `items` it opens them above it; otherwise it is a link. */
export interface NavbarRaisedAction {
  label: string
  icon?: LucideIcon
  href?: string
  items?: NavbarActionItem[]
}

export interface Navbar05Props extends React.ComponentProps<'nav'> {
  /** The tabs, split evenly on both sides of the action. Four reads best. */
  tabs?: NavbarTab[]
  /** `null` leaves the bar with tabs only. */
  action?: NavbarRaisedAction | null
  /** Stick to the bottom of the page while it scrolls. Default true. */
  sticky?: boolean
  /** What a screen reader hears after a tab with a badge. */
  badgeLabel?: (count: number) => string
}

const defaultTabs: NavbarTab[] = [
  { label: 'Home', href: '#', icon: HomeIcon, current: true },
  { label: 'Explore', href: '#', icon: CompassIcon },
  { label: 'Inbox', href: '#', icon: InboxIcon, badge: 3 },
  { label: 'Profile', href: '#', icon: UserIcon },
]

const defaultAction: NavbarRaisedAction = {
  label: 'Create',
  icon: PlusIcon,
  items: [
    { label: 'Note', href: '#', icon: FileTextIcon },
    { label: 'Photo', href: '#', icon: CameraIcon },
    { label: 'Voice memo', href: '#', icon: MicIcon },
  ],
}

/**
 * A tab bar for the bottom of the screen, where thumbs reach: icon tabs on both sides of a
 * raised round button. The current tab gets a pill that grows out from under its icon. The
 * button is a link, or opens a short list of things to make above it, its plus turning into a
 * cross. Wide containers float the bar as a rounded dock instead of an edge to edge strip.
 */
function Navbar05({
  tabs = defaultTabs,
  action = defaultAction,
  sticky = true,
  badgeLabel = (count) => `${count} new`,
  className,
  ...props
}: Navbar05Props) {
  // The tab pressed last, until the page sets `current` itself.
  const [pressed, setPressed] = React.useState<string>()
  const current = pressed ?? tabs.find((t) => t.current)?.label
  const half = action ? Math.ceil(tabs.length / 2) : tabs.length

  const tab = (item: NavbarTab) => (
    <li key={item.label} className="flex flex-1">
      <a
        href={item.href}
        aria-current={item.label === current ? 'page' : undefined}
        onClick={() => setPressed(item.label)}
        className="group flex flex-1 flex-col items-center justify-center gap-1 font-medium text-[11px] text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:text-foreground aria-[current=page]:text-foreground"
      >
        <span className="relative flex h-8 w-14 items-center justify-center rounded-full ring-ring/50 before:absolute before:inset-0 before:scale-x-0 before:rounded-full before:bg-primary/15 before:opacity-0 before:transition-[scale,opacity] before:duration-(--duration-normal,200ms) before:ease-(--easing-emphasized,cubic-bezier(0.16,1,0.3,1)) group-focus-visible:ring-[3px] group-aria-[current=page]:before:scale-x-100 group-aria-[current=page]:before:opacity-100 motion-reduce:before:transition-none [&_svg]:relative [&_svg]:size-5">
          <item.icon aria-hidden />
          {!!item.badge && (
            <span
              aria-hidden
              className="absolute top-0 right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 font-semibold text-[10px] text-white tabular-nums leading-none ring-2 ring-background"
            >
              {item.badge > 99 ? '99+' : item.badge}
            </span>
          )}
        </span>
        {item.label}
        {!!item.badge && <span className="sr-only">, {badgeLabel(item.badge)}</span>}
      </a>
    </li>
  )

  return (
    <nav
      aria-label="Main"
      data-slot="block-navbar-05"
      className={cn(
        // Room above the bar for the raised button, which lets clicks through to the page.
        '@container pointer-events-none w-full pt-5',
        sticky && 'sticky bottom-0 z-(--z-sticky,40)',
        className,
      )}
      {...props}
    >
      <ul className="pointer-events-auto mx-auto flex h-[calc(4rem+env(safe-area-inset-bottom))] items-stretch border-t bg-background/90 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur supports-[backdrop-filter]:bg-background/75 @2xl:mb-4 @2xl:h-16 @2xl:max-w-lg @2xl:rounded-full @2xl:border @2xl:pb-0 @2xl:shadow-lg">
        {tabs.slice(0, half).map(tab)}
        {action && (
          <li className="relative flex w-20 shrink-0 justify-center">
            <RaisedAction action={action} />
          </li>
        )}
        {tabs.slice(half).map(tab)}
      </ul>
    </nav>
  )
}

const raisedClass =
  'group/action absolute -top-5 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 outline-none ring-4 ring-background transition-transform duration-(--duration-fast,150ms) hover:-translate-y-0.5 focus-visible:outline-[3px] focus-visible:outline-ring/50 focus-visible:outline-offset-2 active:scale-95 motion-reduce:transition-none [&_svg]:size-6'

function RaisedAction({ action }: { action: NavbarRaisedAction }) {
  const [open, setOpen] = React.useState(false)
  const Icon = action.icon ?? PlusIcon

  if (!action.items?.length) {
    return (
      <a href={action.href} aria-label={action.label} className={raisedClass}>
        <Icon aria-hidden />
      </a>
    )
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger aria-label={action.label} className={raisedClass}>
        <Icon
          aria-hidden
          className="transition-transform duration-(--duration-normal,200ms) ease-(--easing-spring,ease-out) group-data-[state=open]/action:rotate-45 motion-reduce:transition-none"
        />
      </PopoverTrigger>
      <PopoverContent
        side="top"
        sideOffset={16}
        aria-label={action.label}
        className="w-52 rounded-2xl p-1.5"
      >
        <ul>
          {action.items.map((item) => (
            <li key={item.label}>
              <a
                href={item.href}
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 font-medium text-sm outline-none transition-colors hover:bg-accent focus-visible:bg-accent [&_svg]:size-4 [&_svg]:text-muted-foreground"
              >
                {item.icon && <item.icon aria-hidden />}
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  )
}

export { Navbar05 }
