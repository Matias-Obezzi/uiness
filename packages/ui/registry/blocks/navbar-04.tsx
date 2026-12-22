'use client'

import {
  CreditCardIcon,
  FolderPlusIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  type LucideIcon,
  MenuIcon,
  SearchIcon,
  SettingsIcon,
  UserIcon,
  UserPlusIcon,
} from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  useCommandShortcut,
} from '@/components/ui/command'
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
} from '@/components/ui/drawer'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { HoverHighlight, HoverHighlightItem } from '@/components/ui/hover-highlight'
import { KbdGroup } from '@/components/ui/kbd'
import { NotificationCenter, type NotificationData } from '@/components/ui/notification-center'
import { cn } from '@/lib/utils'

/** Whose app this is. The same shape as the `brand` of the other blocks. */
export interface NavbarBrand {
  name: string
  /** Where the wordmark goes. Default `/`. */
  href?: string
  /** The mark before the name. Without one it shows the first letter. */
  logo?: React.ReactNode
}

export interface NavbarLink {
  label: string
  href: string
  /** Marks the link as the page you are on. */
  current?: boolean
}

export interface NavbarCommand {
  label: string
  href: string
  icon?: LucideIcon
}

export interface NavbarCommandGroup {
  heading: string
  items: NavbarCommand[]
}

export interface NavbarUser {
  name: string
  email: string
  avatar?: string
}

export interface Navbar04Props extends React.ComponentProps<'header'> {
  brand?: NavbarBrand
  links?: NavbarLink[]
  /** What the search lists, besides the links, which come first as pages. */
  commands?: NavbarCommandGroup[]
  notifications?: NotificationData[]
  user?: NavbarUser
  /** The entries of the account menu, before sign out. */
  userMenu?: NavbarCommand[]
  onSignOut?: () => void
  /** Placeholder of the search box, and the name of its button. */
  searchLabel?: string
  /** Heading of the links in the search. */
  pagesLabel?: string
  /** Shown when the search finds nothing. */
  emptyLabel?: string
  signOutLabel?: string
  /** Accessible name of the account button. */
  accountLabel?: string
  /** Accessible name of the menu button, and title of the menu, on narrow widths. */
  menuLabel?: string
}

const defaultLinks: NavbarLink[] = [
  { label: 'Overview', href: '#', current: true },
  { label: 'Projects', href: '#' },
  { label: 'Deployments', href: '#' },
  { label: 'Usage', href: '#' },
  { label: 'Settings', href: '#' },
]

const defaultCommands: NavbarCommandGroup[] = [
  {
    heading: 'Actions',
    items: [
      { label: 'New project', href: '#', icon: FolderPlusIcon },
      { label: 'Invite a teammate', href: '#', icon: UserPlusIcon },
      { label: 'Open settings', href: '#', icon: SettingsIcon },
    ],
  },
]

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000)

const defaultNotifications: NotificationData[] = [
  {
    id: 'n1',
    name: 'Ada Lovelace',
    title: 'Ada commented on Billing revamp',
    description: 'Can we ship the new invoices on Friday?',
    createdAt: minutesAgo(4),
  },
  {
    id: 'n2',
    name: 'Grace Hopper',
    title: 'Deployment to production finished',
    createdAt: minutesAgo(52),
  },
  {
    id: 'n3',
    name: 'Linus Pauling',
    title: 'Linus invited you to Atlas',
    createdAt: minutesAgo(60 * 26),
    read: true,
  },
]

const defaultUserMenu: NavbarCommand[] = [
  { label: 'Profile', href: '#', icon: UserIcon },
  { label: 'Billing', href: '#', icon: CreditCardIcon },
  { label: 'Settings', href: '#', icon: SettingsIcon },
]

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

/**
 * The top bar of an app: the mark, the sections with the current one underlined, a search
 * that opens a command palette (also on ⌘K or Ctrl K), the notifications with an unread count,
 * and the account menu. Narrow containers keep search, the bell and the avatar in the bar and
 * move the sections into a drawer.
 */
function Navbar04({
  brand = { name: 'Atlas', href: '#', logo: <LayoutDashboardIcon /> },
  links = defaultLinks,
  commands = defaultCommands,
  notifications: notificationsProp = defaultNotifications,
  user = { name: 'Rosa Diaz', email: 'rosa@atlas.dev' },
  userMenu = defaultUserMenu,
  onSignOut,
  searchLabel = 'Search',
  pagesLabel = 'Pages',
  emptyLabel = 'No results.',
  signOutLabel = 'Sign out',
  accountLabel = 'Account',
  menuLabel = 'Menu',
  className,
  ...props
}: Navbar04Props) {
  const [menuOpen, setMenuOpen] = React.useState(false)
  const [searchOpen, setSearchOpen] = React.useState(false)
  const [read, setRead] = React.useState<Set<string>>(() => new Set())
  const notifications = notificationsProp.map((n) => (read.has(n.id) ? { ...n, read: true } : n))
  useCommandShortcut(() => setSearchOpen((o) => !o))

  const groups: NavbarCommandGroup[] =
    links.length > 0 ? [{ heading: pagesLabel, items: links }, ...commands] : commands
  const go = (href: string) => {
    setSearchOpen(false)
    window.location.assign(href)
  }

  return (
    <header
      data-slot="block-navbar-04"
      className={cn('@container w-full border-b bg-background', className)}
      {...props}
    >
      <div className="flex h-14 items-center gap-2 px-4">
        {links.length > 0 && (
          <Button
            variant="ghost"
            size="icon"
            aria-label={menuLabel}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
            className="-ml-2 @3xl:hidden"
          >
            <MenuIcon />
          </Button>
        )}
        <a
          href={brand.href ?? '/'}
          className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] flex shrink-0 items-center gap-2 rounded-md font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <span
            aria-hidden
            className="flex size-7 items-center justify-center rounded-md bg-foreground text-background text-xs [&_svg]:size-4"
          >
            {brand.logo ?? brand.name.charAt(0)}
          </span>
          <span className="hidden @sm:inline">{brand.name}</span>
        </a>

        {links.length > 0 && (
          <nav aria-label="Main" className="ml-4 hidden self-stretch @3xl:flex">
            <HoverHighlight highlightClassName="rounded-md bg-accent" duration={150}>
              <ul className="flex h-full items-stretch">
                {links.map((link) => (
                  <li key={link.label} className="flex items-center">
                    <HoverHighlightItem>
                      <a
                        href={link.href}
                        aria-current={link.current ? 'page' : undefined}
                        className="relative block rounded-md px-3 py-1.5 text-muted-foreground text-sm outline-none transition-colors after:absolute after:inset-x-3 after:-bottom-[calc(0.75rem+1px)] after:h-0.5 after:rounded-full after:bg-foreground after:opacity-0 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-[current=page]:text-foreground aria-[current=page]:after:opacity-100"
                      >
                        {link.label}
                      </a>
                    </HoverHighlightItem>
                  </li>
                ))}
              </ul>
            </HoverHighlight>
          </nav>
        )}

        <div className="ml-auto flex items-center gap-1">
          <Button
            variant="outline"
            onClick={() => setSearchOpen(true)}
            aria-label={searchLabel}
            className="hidden w-56 justify-start gap-2 px-3 font-normal text-muted-foreground @2xl:inline-flex"
          >
            <SearchIcon />
            <span className="flex-1 text-left">{searchLabel}…</span>
            <KbdGroup keys="mod+k" aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSearchOpen(true)}
            aria-label={searchLabel}
            className="rounded-full @2xl:hidden"
          >
            <SearchIcon />
          </Button>
          <NotificationCenter
            notifications={notifications}
            onRead={(id) => setRead((r) => new Set(r).add(id))}
            onReadAll={() => setRead(new Set(notificationsProp.map((n) => n.id)))}
          />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`${accountLabel}: ${user.name}`}
                className="ml-1 rounded-full"
              >
                <Avatar className="size-8">
                  {user.avatar && <AvatarImage src={user.avatar} alt="" />}
                  <AvatarFallback className="text-xs">{initials(user.name)}</AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="font-normal">
                <span className="block truncate font-medium text-sm">{user.name}</span>
                <span className="block truncate text-muted-foreground text-xs">{user.email}</span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {userMenu.map((item) => (
                <DropdownMenuItem key={item.label} asChild>
                  <a href={item.href}>
                    {item.icon && <item.icon aria-hidden />}
                    {item.label}
                  </a>
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={onSignOut}>
                <LogOutIcon aria-hidden />
                {signOutLabel}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <CommandDialog open={searchOpen} onOpenChange={setSearchOpen} label={searchLabel}>
        <CommandInput placeholder={`${searchLabel}…`} />
        <CommandList>
          <CommandEmpty>{emptyLabel}</CommandEmpty>
          {groups.map((group) => (
            <CommandGroup key={group.heading} heading={group.heading}>
              {group.items.map((item) => (
                <CommandItem key={item.label} onSelect={() => go(item.href)}>
                  {item.icon && <item.icon aria-hidden />}
                  {item.label}
                </CommandItem>
              ))}
            </CommandGroup>
          ))}
        </CommandList>
      </CommandDialog>

      {links.length > 0 && (
        <Drawer open={menuOpen} onOpenChange={setMenuOpen}>
          <DrawerContent side="left" className="w-[min(18rem,85vw)]">
            <DrawerTitle className="flex items-center gap-2 px-4 pt-4 font-semibold">
              {brand.name}
            </DrawerTitle>
            <DrawerDescription className="sr-only">{menuLabel}</DrawerDescription>
            <DrawerBody className="px-2 pt-3">
              <nav aria-label="Main">
                <ul className="flex flex-col gap-0.5">
                  {links.map((link) => (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        aria-current={link.current ? 'page' : undefined}
                        onClick={() => setMenuOpen(false)}
                        className="flex rounded-md px-3 py-2.5 font-medium text-sm outline-none transition-colors hover:bg-accent focus-visible:bg-accent aria-[current=page]:bg-accent"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </DrawerBody>
          </DrawerContent>
        </Drawer>
      )}
    </header>
  )
}

export { Navbar04 }
