'use client'

import {
  ArrowUpRightIcon,
  BadgeCheckIcon,
  CalendarHeartIcon,
  CameraIcon,
  type LucideIcon,
  MailIcon,
  MusicIcon,
  PlayIcon,
  RssIcon,
  ShoppingBagIcon,
} from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { CopyButton } from '@/components/ui/copy-button'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface BioLink {
  label: string
  href: string
  icon?: LucideIcon
  /** A smaller line under the label. */
  description?: string
  /** A wide picture on top makes it a featured card. */
  image?: string
}

export interface BioSocial {
  /** What screen readers say, like "Instagram". */
  label: string
  href: string
  icon: LucideIcon
}

export type Profile04Theme = 'default' | 'sunset' | 'ocean' | 'paper'

export interface Profile04Labels {
  verified: string
  share: string
  socials: string
  links: string
}

export interface Profile04Props extends Omit<React.ComponentProps<'section'>, 'children'> {
  name?: string
  bio?: React.ReactNode
  /** The avatar picture. Without it the initials show. */
  image?: string
  verified?: boolean
  links?: BioLink[]
  socials?: BioSocial[]
  /** The colors of the page. `default` follows the app's own theme. */
  theme?: Profile04Theme
  /** How the link buttons are drawn. Default `solid`. */
  buttonStyle?: 'solid' | 'outline' | 'soft'
  /** The address the share button copies. Default the page's own. `null` hides the button. */
  shareUrl?: string | null
  /** Called before the browser follows a link, for counting clicks. */
  onLinkClick?: (link: BioLink) => void
  labels?: Partial<Profile04Labels>
}

const defaultLabels: Profile04Labels = {
  verified: 'Verified',
  share: 'Copy link to this page',
  socials: 'Elsewhere',
  links: 'Links',
}

const defaultLinks: BioLink[] = [
  {
    label: 'Winter batch is live',
    description: 'Mugs, bowls and the speckled vases. Ships in a week.',
    href: '#',
    image: '/img/gallery-3.png',
  },
  { label: 'Shop the studio', href: '#', icon: ShoppingBagIcon },
  { label: 'Book a wheel class', href: '#', icon: CalendarHeartIcon },
  { label: 'Studio playlist', href: '#', icon: MusicIcon },
  { label: 'Monthly letter', description: 'One email, first Sunday', href: '#', icon: RssIcon },
]

const defaultSocials: BioSocial[] = [
  { label: 'Photos', href: '#', icon: CameraIcon },
  { label: 'Videos', href: '#', icon: PlayIcon },
  { label: 'Email', href: 'mailto:hello@example.com', icon: MailIcon },
]

// Each theme is four colors the rest of the block reads, so a link style works on any of them.
const themes: Record<Profile04Theme, React.CSSProperties> = {
  default: {
    '--lb-bg': 'var(--background)',
    '--lb-fg': 'var(--foreground)',
    '--lb-accent': 'var(--primary)',
    '--lb-accent-fg': 'var(--primary-foreground)',
  } as React.CSSProperties,
  sunset: {
    '--lb-bg':
      'linear-gradient(160deg, oklch(0.78 0.14 40), oklch(0.62 0.2 10) 55%, oklch(0.5 0.2 330))',
    '--lb-fg': 'oklch(0.99 0 0)',
    '--lb-accent': 'oklch(0.99 0 0)',
    '--lb-accent-fg': 'oklch(0.42 0.17 10)',
  } as React.CSSProperties,
  ocean: {
    '--lb-bg': 'linear-gradient(180deg, oklch(0.25 0.05 250), oklch(0.42 0.09 215))',
    '--lb-fg': 'oklch(0.97 0.01 220)',
    '--lb-accent': 'oklch(0.82 0.12 195)',
    '--lb-accent-fg': 'oklch(0.22 0.05 240)',
  } as React.CSSProperties,
  paper: {
    '--lb-bg': 'oklch(0.96 0.015 85)',
    '--lb-fg': 'oklch(0.22 0.01 60)',
    '--lb-accent': 'oklch(0.22 0.01 60)',
    '--lb-accent-fg': 'oklch(0.96 0.015 85)',
  } as React.CSSProperties,
}

const buttonStyles = {
  solid: 'bg-(--lb-accent) text-(--lb-accent-fg) shadow-sm',
  outline: 'border-2 border-(--lb-fg) text-(--lb-fg) hover:bg-(--lb-fg)/10',
  soft: 'border border-(--lb-fg)/15 bg-(--lb-fg)/10 text-(--lb-fg) backdrop-blur-md hover:bg-(--lb-fg)/15',
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('')

/**
 * A link-in-bio page: one narrow column with the avatar, a line about the person, their links
 * as big buttons, and a row of social icons. A link with a picture becomes a featured card.
 * Pressing a link squeezes it and sends a ripple out from where you pressed. Four color themes
 * and three button styles come through props; `default` follows the app's own colors.
 */
function Profile04({
  name = 'Inés Duarte',
  bio = 'Ceramics from a tiny studio by the sea. Classes on weekends.',
  image,
  verified = true,
  links = defaultLinks,
  socials = defaultSocials,
  theme = 'default',
  buttonStyle = 'solid',
  shareUrl,
  onLinkClick,
  labels: labelsProp,
  className,
  style,
  ...props
}: Profile04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const reduced = useReducedMotion()

  const press = (event: React.MouseEvent<HTMLAnchorElement>, link: BioLink) => {
    onLinkClick?.(link)
    if (reduced) return
    const anchor = event.currentTarget
    const ripple = anchor.querySelector<HTMLElement>('[data-slot=profile-link-ripple]')
    const rect = anchor.getBoundingClientRect()
    // A keyboard press has no pointer position: the ripple starts from the middle.
    const x = event.detail === 0 ? rect.width / 2 : event.clientX - rect.left
    const y = event.detail === 0 ? rect.height / 2 : event.clientY - rect.top
    const size = Math.max(rect.width, rect.height) * 2.2
    anchor.animate?.(
      [{ transform: 'scale(1)' }, { transform: 'scale(0.97)' }, { transform: 'scale(1)' }],
      { duration: 280, easing: 'cubic-bezier(0.3, 0.7, 0.4, 1.4)' },
    )
    if (!ripple) return
    Object.assign(ripple.style, {
      left: `${x}px`,
      top: `${y}px`,
      width: `${size}px`,
      height: `${size}px`,
    })
    ripple.animate?.(
      [
        { transform: 'translate(-50%, -50%) scale(0)', opacity: 0.35 },
        { transform: 'translate(-50%, -50%) scale(1)', opacity: 0 },
      ],
      { duration: 650, easing: 'ease-out' },
    )
  }

  return (
    <section
      data-slot="block-profile-04"
      data-theme={theme}
      aria-labelledby={`${id}-name`}
      className={cn('@container relative w-full text-(--lb-fg)', className)}
      style={{ ...themes[theme], background: 'var(--lb-bg)', ...style }}
      {...props}
    >
      {shareUrl !== null && (
        <CopyButton
          value={() => shareUrl ?? window.location.href}
          label={labels.share}
          variant="ghost"
          size="icon"
          className="absolute top-4 right-4 rounded-full text-(--lb-fg) hover:bg-(--lb-fg)/10 hover:text-(--lb-fg)"
        />
      )}
      <div className="mx-auto flex max-w-md flex-col items-center px-5 py-14">
        <Avatar className="size-24 shadow-lg ring-4 ring-(--lb-fg)/20">
          {image && <AvatarImage src={image} alt="" />}
          <AvatarFallback className="bg-(--lb-accent) font-semibold text-(--lb-accent-fg) text-3xl">
            {initials(name)}
          </AvatarFallback>
        </Avatar>
        <div className="mt-4 flex items-center gap-1.5">
          <h2 id={`${id}-name`} className="font-semibold text-xl">
            {name}
          </h2>
          {verified && (
            <BadgeCheckIcon
              role="img"
              aria-label={labels.verified}
              className="size-5 fill-(--lb-accent) text-(--lb-accent-fg)"
            />
          )}
        </div>
        {bio != null && <p className="mt-1 text-pretty text-center opacity-80">{bio}</p>}

        {socials.length > 0 && (
          <ul aria-label={labels.socials} className="mt-4 flex gap-1">
            {socials.map(({ label, href, icon: Icon }) => (
              <li key={label}>
                <a
                  href={href}
                  aria-label={label}
                  className="flex size-11 items-center justify-center rounded-full outline-none transition-[background-color,transform] hover:-translate-y-0.5 hover:bg-(--lb-fg)/10 focus-visible:ring-[3px] focus-visible:ring-(--lb-fg)/50 motion-reduce:hover:translate-y-0"
                >
                  <Icon aria-hidden className="size-5" />
                </a>
              </li>
            ))}
          </ul>
        )}

        <ul aria-label={labels.links} className="mt-6 flex w-full flex-col gap-3">
          {links.map((link) => {
            const Icon = link.icon
            return (
              <li key={`${link.label}-${link.href}`}>
                <a
                  href={link.href}
                  onClick={(event) => press(event, link)}
                  className={cn(
                    'group relative flex w-full items-center gap-3 overflow-hidden rounded-2xl text-left outline-none transition-[background-color,box-shadow] focus-visible:ring-[3px] focus-visible:ring-(--lb-fg)/50',
                    link.image ? 'flex-col items-stretch gap-0' : 'min-h-14 px-4 py-3',
                    buttonStyles[buttonStyle],
                  )}
                >
                  {link.image ? (
                    <>
                      <img
                        src={link.image}
                        alt=""
                        className="aspect-[2/1] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
                      />
                      <span className="flex items-center gap-3 px-4 py-3">
                        <LinkText link={link} />
                      </span>
                    </>
                  ) : (
                    <>
                      {Icon && (
                        <span
                          aria-hidden
                          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-current/10"
                        >
                          <Icon className="size-4.5" />
                        </span>
                      )}
                      <LinkText link={link} />
                    </>
                  )}
                  <span
                    aria-hidden
                    data-slot="profile-link-ripple"
                    className="pointer-events-none absolute size-0 rounded-full bg-current opacity-0"
                  />
                </a>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

function LinkText({ link }: { link: BioLink }) {
  return (
    <>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{link.label}</span>
        {link.description && <span className="block text-sm opacity-75">{link.description}</span>}
      </span>
      <ArrowUpRightIcon
        aria-hidden
        className="size-4 shrink-0 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none"
      />
    </>
  )
}

export { Profile04 }
