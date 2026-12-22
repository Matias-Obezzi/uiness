'use client'

import {
  ArrowRightIcon,
  BarChart3Icon,
  BookOpenIcon,
  BotIcon,
  BuildingIcon,
  type LucideIcon,
  MenuIcon,
  NewspaperIcon,
  RocketIcon,
  ShieldCheckIcon,
  ShoppingBagIcon,
  UsersIcon,
  WorkflowIcon,
} from 'lucide-react'
import * as React from 'react'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerTitle,
} from '@/components/ui/drawer'
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from '@/components/ui/navigation-menu'
import { cn } from '@/lib/utils'

/** Whose site this is. The same shape as the `brand` of the other blocks. */
export interface NavbarBrand {
  name: string
  /** Where the wordmark goes. Default `/`. */
  href?: string
  /** The mark before the name. Without one it shows the first letter. */
  logo?: React.ReactNode
}

export interface NavbarAction {
  label: string
  href: string
}

export interface MegaMenuLink {
  label: string
  href: string
  /** One line under the label. */
  description?: string
  icon?: LucideIcon
}

export interface MegaMenuSection {
  heading: string
  links: MegaMenuLink[]
}

/** The card on the side of a panel, for the one thing worth a picture. */
export interface MegaMenuFeatured {
  title: string
  description?: string
  href: string
  image: string
  /** A small word over the title, like "New". */
  eyebrow?: string
}

/** A top level entry: a plain link with `href`, or a panel with `sections`. */
export interface MegaMenuItem {
  label: string
  href?: string
  sections?: MegaMenuSection[]
  featured?: MegaMenuFeatured
}

export interface Navbar03Props extends React.ComponentProps<'header'> {
  brand?: NavbarBrand
  items?: MegaMenuItem[]
  secondaryAction?: NavbarAction | null
  primaryAction?: NavbarAction | null
  sticky?: boolean
  /** Accessible name of the menu button, and title of the menu, on narrow widths. */
  menuLabel?: string
}

const defaultItems: MegaMenuItem[] = [
  {
    label: 'Product',
    featured: {
      eyebrow: 'New',
      title: 'Agents that ship',
      description: 'Hand off the busywork and review the result.',
      href: '#',
      image: '/img/gallery-2.png',
    },
    sections: [
      {
        heading: 'Platform',
        links: [
          {
            label: 'Workflows',
            href: '#',
            description: 'Automate any process',
            icon: WorkflowIcon,
          },
          { label: 'Agents', href: '#', description: 'AI that does the work', icon: BotIcon },
          { label: 'Analytics', href: '#', description: 'See what moves', icon: BarChart3Icon },
        ],
      },
      {
        heading: 'Trust',
        links: [
          { label: 'Security', href: '#', description: 'SOC 2 and SSO', icon: ShieldCheckIcon },
          { label: 'Teams', href: '#', description: 'Roles and spaces', icon: UsersIcon },
        ],
      },
    ],
  },
  {
    label: 'Solutions',
    sections: [
      {
        heading: 'By size',
        links: [
          { label: 'Startups', href: '#', description: 'Move fast from day one', icon: RocketIcon },
          { label: 'Enterprise', href: '#', description: 'Scale with control', icon: BuildingIcon },
        ],
      },
      {
        heading: 'By team',
        links: [
          { label: 'Commerce', href: '#', description: 'Orders to support', icon: ShoppingBagIcon },
          {
            label: 'Operations',
            href: '#',
            description: 'Run the back office',
            icon: WorkflowIcon,
          },
        ],
      },
    ],
  },
  {
    label: 'Resources',
    featured: {
      title: 'The 2027 automation report',
      description: 'What 400 teams automated first.',
      href: '#',
      image: '/img/gallery-4.png',
    },
    sections: [
      {
        heading: 'Learn',
        links: [
          { label: 'Docs', href: '#', description: 'Guides and API', icon: BookOpenIcon },
          { label: 'Blog', href: '#', description: 'News and stories', icon: NewspaperIcon },
        ],
      },
    ],
  },
  { label: 'Pricing', href: '#' },
]

/**
 * A site header whose entries open wide panels: columns of links with an icon and a line each,
 * and a picture card for the thing worth featuring. The panels share one box that resizes and
 * slides between them, and the arrow keys move through it. Narrow containers fold everything
 * into a drawer where each panel becomes a section that opens in place.
 */
function Navbar03({
  brand = { name: 'Northwind', href: '#' },
  items = defaultItems,
  secondaryAction = { label: 'Sign in', href: '#' },
  primaryAction = { label: 'Book a demo', href: '#' },
  sticky = false,
  menuLabel = 'Menu',
  className,
  ...props
}: Navbar03Props) {
  const [open, setOpen] = React.useState(false)
  const close = () => setOpen(false)

  return (
    <header
      data-slot="block-navbar-03"
      className={cn(
        '@container w-full border-b bg-background',
        sticky && 'sticky top-0 z-(--z-sticky,40)',
        className,
      )}
      {...props}
    >
      <div className="relative mx-auto flex h-16 max-w-6xl items-center gap-6 px-6">
        <a
          href={brand.href ?? '/'}
          className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] flex shrink-0 items-center gap-2 rounded-md font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <span
            aria-hidden
            className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground [&_svg]:size-4"
          >
            {brand.logo ?? brand.name.charAt(0)}
          </span>
          {brand.name}
        </a>

        {items.length > 0 && (
          // Static, so the shared panel lines up with the whole bar instead of the triggers.
          <NavigationMenu
            aria-label="Main"
            className="static hidden @3xl:flex [&>div:last-child]:inset-x-0"
          >
            <NavigationMenuList>
              {items.map((item) => (
                <NavigationMenuItem key={item.label}>
                  {item.sections ? (
                    <>
                      <NavigationMenuTrigger className="bg-transparent">
                        {item.label}
                      </NavigationMenuTrigger>
                      <NavigationMenuContent className="md:w-[min(52rem,calc(100cqw-3rem))]">
                        <MegaPanel item={item} />
                      </NavigationMenuContent>
                    </>
                  ) : (
                    <NavigationMenuLink
                      href={item.href}
                      className={cn(navigationMenuTriggerStyle(), 'bg-transparent')}
                    >
                      {item.label}
                    </NavigationMenuLink>
                  )}
                </NavigationMenuItem>
              ))}
            </NavigationMenuList>
          </NavigationMenu>
        )}

        <div className="ml-auto flex items-center gap-2">
          {secondaryAction && (
            <Button asChild variant="ghost" size="sm" className="hidden @3xl:inline-flex">
              <a href={secondaryAction.href}>{secondaryAction.label}</a>
            </Button>
          )}
          {primaryAction && (
            <Button asChild size="sm" className="hidden @md:inline-flex">
              <a href={primaryAction.href}>{primaryAction.label}</a>
            </Button>
          )}
          {items.length > 0 && (
            <Button
              variant="ghost"
              size="icon"
              aria-label={menuLabel}
              aria-expanded={open}
              onClick={() => setOpen(true)}
              className="-mr-2 @3xl:hidden"
            >
              <MenuIcon />
            </Button>
          )}
        </div>
      </div>

      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent side="right" className="w-[min(24rem,100vw)]">
          <DrawerTitle className="px-6 pt-5 font-semibold">{menuLabel}</DrawerTitle>
          <DrawerDescription className="sr-only">{brand.name}</DrawerDescription>
          <DrawerBody className="px-6">
            <nav aria-label="Main">
              <Accordion type="multiple">
                {items.map((item) =>
                  item.sections ? (
                    <AccordionItem key={item.label} value={item.label}>
                      <AccordionTrigger className="text-base">{item.label}</AccordionTrigger>
                      <AccordionContent>
                        {item.sections.map((section) => (
                          <div key={section.heading} className="mt-2 first:mt-0">
                            <p className="px-2 pb-1 font-medium text-muted-foreground text-xs">
                              {section.heading}
                            </p>
                            <ul>
                              {section.links.map((link) => (
                                <li key={link.label}>
                                  <a
                                    href={link.href}
                                    onClick={close}
                                    className="flex items-center gap-3 rounded-md px-2 py-2.5 outline-none hover:bg-accent focus-visible:bg-accent [&_svg]:size-4 [&_svg]:text-muted-foreground"
                                  >
                                    {link.icon && <link.icon aria-hidden />}
                                    {link.label}
                                  </a>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </AccordionContent>
                    </AccordionItem>
                  ) : (
                    <a
                      key={item.label}
                      href={item.href}
                      onClick={close}
                      className="flex border-b py-4 font-medium text-base outline-none last:border-b-0 hover:underline focus-visible:underline"
                    >
                      {item.label}
                    </a>
                  ),
                )}
              </Accordion>
            </nav>
          </DrawerBody>
          {(secondaryAction || primaryAction) && (
            <DrawerFooter className="flex flex-col gap-2 px-6 pb-6">
              {secondaryAction && (
                <Button asChild variant="outline">
                  <a href={secondaryAction.href} onClick={close}>
                    {secondaryAction.label}
                  </a>
                </Button>
              )}
              {primaryAction && (
                <Button asChild>
                  <a href={primaryAction.href} onClick={close}>
                    {primaryAction.label}
                  </a>
                </Button>
              )}
            </DrawerFooter>
          )}
        </DrawerContent>
      </Drawer>
    </header>
  )
}

/** One panel: the columns of links, then the featured card on the right when there is one. */
function MegaPanel({ item }: { item: MegaMenuItem }) {
  const { featured, sections = [] } = item
  return (
    <div className={cn('grid gap-2 p-2', featured ? 'grid-cols-[1fr_16rem]' : 'grid-cols-1')}>
      <div className="grid auto-cols-fr grid-flow-col gap-2">
        {sections.map((section) => (
          <div key={section.heading}>
            <p className="px-3 pt-2 pb-1 font-medium text-muted-foreground text-xs">
              {section.heading}
            </p>
            <ul>
              {section.links.map((link) => (
                <li key={link.label}>
                  <NavigationMenuLink
                    href={link.href}
                    className="group/link flex-row items-start gap-3 p-3"
                  >
                    {link.icon && (
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-background text-muted-foreground shadow-xs transition-colors group-hover/link:border-primary/40 group-hover/link:text-primary [&_svg]:size-4">
                        <link.icon aria-hidden className="text-current" />
                      </span>
                    )}
                    <span className="flex flex-col gap-0.5">
                      <span className="font-medium text-foreground">{link.label}</span>
                      {link.description && (
                        <span className="text-muted-foreground text-xs">{link.description}</span>
                      )}
                    </span>
                  </NavigationMenuLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {featured && (
        <NavigationMenuLink
          href={featured.href}
          className="group/featured relative isolate min-h-56 justify-end gap-1 overflow-hidden rounded-lg p-4 text-white hover:bg-transparent focus:bg-transparent"
        >
          <img
            src={featured.image}
            alt=""
            className="absolute inset-0 -z-10 size-full object-cover transition-transform duration-(--duration-slow,300ms) group-hover/featured:scale-105 motion-reduce:transition-none"
          />
          <span
            aria-hidden
            className="absolute inset-0 -z-10 bg-linear-to-t from-black/85 via-black/40 to-transparent"
          />
          {featured.eyebrow && (
            <span className="w-fit rounded-full bg-white/20 px-2 py-0.5 font-medium text-xs backdrop-blur">
              {featured.eyebrow}
            </span>
          )}
          <span className="flex items-center gap-1 font-semibold">
            {featured.title}
            <ArrowRightIcon className="size-4 text-white transition-transform group-hover/featured:translate-x-0.5" />
          </span>
          {featured.description && (
            <span className="text-white/80 text-xs">{featured.description}</span>
          )}
        </NavigationMenuLink>
      )}
    </div>
  )
}

export { Navbar03 }
