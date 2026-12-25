'use client'

import * as React from 'react'
import { HoverImageList, HoverImageListItem } from '@/components/ui/hover-image-list'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { cn } from '@/lib/utils'

export interface TeamIndexMember {
  name: string
  role: string
  /** The group the filter sorts by, like "Design". */
  team: string
  /** A portrait, shown floating by the pointer, or inline on touch screens. */
  photo: string
  /** Where the name links to: a profile, a page, a social account. */
  href: string
  city?: string
}

export interface Team04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** An optional small line above the heading. Off unless you pass one. */
  eyebrow?: React.ReactNode
  title?: React.ReactNode
  description?: React.ReactNode
  members?: TeamIndexMember[]
  /** The first filter, which shows everyone. */
  allLabel?: string
  /** The name of the filter for screen readers. */
  filterLabel?: string
}

const defaultMembers: TeamIndexMember[] = [
  {
    name: 'Ana Ruiz',
    role: 'Co-founder',
    team: 'Product',
    photo: '/img/gallery-1.png',
    href: '#',
    city: 'Buenos Aires',
  },
  {
    name: 'Tom Becker',
    role: 'Co-founder',
    team: 'Engineering',
    photo: '/img/gallery-2.png',
    href: '#',
    city: 'Berlin',
  },
  {
    name: 'Priya Natarajan',
    role: 'Design lead',
    team: 'Design',
    photo: '/img/gallery-3.png',
    href: '#',
    city: 'Bangalore',
  },
  {
    name: 'Leo Martins',
    role: 'Mobile',
    team: 'Engineering',
    photo: '/img/gallery-4.png',
    href: '#',
    city: 'Lisbon',
  },
  {
    name: 'Sara Okafor',
    role: 'Customer success',
    team: 'Support',
    photo: '/img/gallery-5.png',
    href: '#',
    city: 'Lagos',
  },
  {
    name: 'Mei Chen',
    role: 'Platform',
    team: 'Engineering',
    photo: '/img/gallery-3.png',
    href: '#',
    city: 'Taipei',
  },
]

/**
 * The team as an editorial index: one big name per row, with role and city at the end.
 * Pointing at a name brings up the person's portrait, which trails the pointer; on touch
 * screens each row shows it inline. A row of segments above filters the list by team, each
 * with its head count.
 */
function Team04({
  eyebrow,
  title = 'The index',
  description = 'Everyone who builds, designs and answers for the product. Point at a name to meet them.',
  members = defaultMembers,
  allLabel = 'Everyone',
  filterLabel = 'Filter by team',
  className,
  ...props
}: Team04Props) {
  const headingId = React.useId()
  const [team, setTeam] = React.useState('')
  const teams = [...new Set(members.map((m) => m.team))]
  const shown = team ? members.filter((m) => m.team === team) : members

  return (
    <section
      data-slot="block-team-04"
      aria-labelledby={headingId}
      className={cn('@container relative w-full', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-6 py-16 @3xl:py-24 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] @4xl:gap-16">
        <div className="@4xl:sticky @4xl:top-24 @4xl:self-start">
          {eyebrow && <p className="mb-3 text-eyebrow text-primary uppercase">{eyebrow}</p>}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}
          {teams.length > 1 && (
            <div className="-mx-1 mt-8 max-w-full overflow-x-auto p-1">
              <SegmentedControl
                aria-label={filterLabel}
                size="sm"
                value={team}
                onValueChange={setTeam}
              >
                {['', ...teams].map((t) => (
                  <SegmentedControlItem key={t} value={t}>
                    {t || allLabel}{' '}
                    <span className="text-muted-foreground tabular-nums">
                      {t ? members.filter((m) => m.team === t).length : members.length}
                    </span>
                  </SegmentedControlItem>
                ))}
              </SegmentedControl>
            </div>
          )}
        </div>

        <HoverImageList imageClassName="aspect-[3/4] w-44">
          {shown.map((member, i) => (
            <HoverImageListItem
              key={member.name}
              href={member.href}
              image={member.photo}
              meta={[member.role, member.city].filter(Boolean).join(' · ')}
              // The rows of a new filter rise in one after another.
              style={{ transitionDelay: `${i * 40}ms` }}
              className="transition-[opacity,translate] duration-500 ease-out starting:translate-y-2 starting:opacity-0 motion-reduce:transition-none"
            >
              {member.name}
            </HoverImageListItem>
          ))}
        </HoverImageList>
      </div>
    </section>
  )
}

export { Team04 }
