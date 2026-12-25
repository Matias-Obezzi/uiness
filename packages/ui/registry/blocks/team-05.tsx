'use client'

import { ArrowRightIcon, ArrowUpRightIcon } from 'lucide-react'
import * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Marquee3D } from '@/components/ui/marquee-3d'
import { NumberTicker } from '@/components/ui/number-ticker'
import { cn } from '@/lib/utils'

export interface TeamRole {
  title: string
  /** The team it sits in, like "Engineering". */
  team: string
  /** Where, like "Remote, Europe". */
  location: string
  href: string
}

export interface TeamStat {
  value: number
  label: string
}

export interface Team05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** An optional small line above the heading. Off unless you pass one. */
  eyebrow?: React.ReactNode
  title?: React.ReactNode
  description?: React.ReactNode
  /** Photos of the team at work, for the moving wall. Decoration, so they need no alt text. */
  photos?: string[]
  /** Figures that count up under the heading. */
  stats?: TeamStat[]
  /** The heading over the roles; the count of roles shows beside it. */
  rolesTitle?: string
  roles?: TeamRole[]
  /** The button under the roles, like "See all roles". `null` hides it. */
  action?: { label: string; href: string } | null
}

const defaultPhotos = [1, 2, 3, 4, 5, 3, 1, 5, 2].map((n) => `/img/gallery-${n}.png`)

const defaultStats: TeamStat[] = [
  { value: 48, label: 'people' },
  { value: 14, label: 'countries' },
  { value: 4, label: 'offsites a year' },
]

const defaultRoles: TeamRole[] = [
  { title: 'Senior frontend engineer', team: 'Engineering', location: 'Remote, Europe', href: '#' },
  { title: 'Product designer', team: 'Design', location: 'Remote, Americas', href: '#' },
  { title: 'Support specialist', team: 'Customer success', location: 'Lisbon', href: '#' },
  { title: 'Developer advocate', team: 'Marketing', location: 'Remote', href: '#' },
]

/**
 * A "join us" section: a tilted wall of team photos drifting up and down beside the pitch,
 * figures that count up, and the open roles with their count. The wall pauses under the
 * pointer and stands still with reduced motion.
 */
function Team05({
  eyebrow,
  title = 'Do the best work of your life, from anywhere',
  description = 'We are a small, remote team that ships every week and meets in person four times a year.',
  photos = defaultPhotos,
  stats = defaultStats,
  rolesTitle = 'Open roles',
  roles = defaultRoles,
  action = { label: 'See all roles', href: '#' },
  className,
  ...props
}: Team05Props) {
  const headingId = React.useId()
  return (
    <section
      data-slot="block-team-05"
      aria-labelledby={headingId}
      className={cn('@container relative w-full overflow-hidden', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 py-16 @3xl:py-24 @4xl:grid-cols-2 @4xl:gap-12">
        <div>
          {eyebrow && <p className="mb-3 text-eyebrow text-primary uppercase">{eyebrow}</p>}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}

          {stats.length > 0 && (
            <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-4">
              {stats.map((stat) => (
                <div key={stat.label} className="flex flex-col-reverse">
                  <dt className="text-muted-foreground text-sm">{stat.label}</dt>
                  <dd className="font-semibold text-3xl tracking-tight">
                    <NumberTicker value={stat.value} />
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {roles.length > 0 && (
            <div className="mt-10">
              <h3 className="flex items-center gap-2 font-medium text-sm">
                {rolesTitle}
                <Badge variant="secondary" className="tabular-nums">
                  {roles.length}
                </Badge>
              </h3>
              <ul className="mt-3 divide-y border-y">
                {roles.map((role) => (
                  <li key={role.title + role.location}>
                    <a
                      href={role.href}
                      className="group flex items-center gap-4 py-3 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium text-sm">{role.title}</span>
                        <span className="block text-muted-foreground text-xs">
                          {role.team} · {role.location}
                        </span>
                      </span>
                      <ArrowUpRightIcon
                        aria-hidden="true"
                        className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground motion-reduce:transition-none"
                      />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {action && (
            <Button asChild className="mt-8">
              <a href={action.href}>
                {action.label}
                <ArrowRightIcon />
              </a>
            </Button>
          )}
        </div>

        {photos.length > 0 && (
          <Marquee3D aria-hidden="true" className="h-80 @4xl:h-[36rem]">
            {photos.map((src, i) => (
              <img
                // biome-ignore lint/suspicious/noArrayIndexKey: the same photo may come twice
                key={i}
                src={src}
                alt=""
                loading="lazy"
                className="aspect-[3/4] w-full rounded-xl object-cover shadow-lg"
              />
            ))}
          </Marquee3D>
        )}
      </div>
    </section>
  )
}

export { Team05 }
