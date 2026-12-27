'use client'

import * as React from 'react'
import { ApertureReveal } from '@/components/ui/aperture-reveal'
import { FitText } from '@/components/ui/fit-text'
import { HoverImageList, HoverImageListItem } from '@/components/ui/hover-image-list'
import { RevealButton } from '@/components/ui/reveal-button'
import { cn } from '@/lib/utils'
// Blocks install next to each other in the components folder, so a relative path resolves in
// the registry and in a project alike.
import { Contact05 } from './contact-05'

export interface StudioProject {
  title: string
  /** The kind of work and the year, shown at the end of the row. */
  meta: string
  image: string
  /** What the picture shows, read where it appears on its own. */
  alt: string
  href: string
}

export interface TemplateStudioProps extends React.ComponentProps<'div'> {
  /** The studio's name, for the header, the footer and the contact line. */
  brand?: string
  /** The statement set to fill the width, one line per `\n`. Keep lines short. */
  statement?: string
  /** What the studio does, for whom and where, in a sentence or two. */
  description?: React.ReactNode
  /** The work, newest first. The first one is also shown large. */
  projects?: StudioProject[]
  email?: string
}

const defaultProjects: StudioProject[] = [
  {
    title: 'Glass Atrium, Calgary',
    meta: 'Architecture, 2026',
    image: '/img/photos/skylight.jpg',
    alt: 'Looking up into a glass dome held by a steel grid',
    href: '#atrium',
  },
  {
    title: 'Hanover Street Rooms',
    meta: 'Interiors, 2025',
    image: '/img/photos/wood-room.jpg',
    alt: 'A wood-panelled room with a yellow chair and a plant',
    href: '#hanover',
  },
  {
    title: 'Kontor Café',
    meta: 'Interiors, 2025',
    image: '/img/photos/workplace.jpg',
    alt: 'A café counter with wooden drawers and brass lamps',
    href: '#kontor',
  },
  {
    title: 'Dolomites Field Guide',
    meta: 'Book, 2024',
    image: '/img/photos/ridges.jpg',
    alt: 'Snow on granite ridges above a larch forest',
    href: '#dolomites',
  },
  {
    title: 'Still Water',
    meta: 'Exhibition, 2023',
    image: '/img/photos/fog-lake.jpg',
    alt: 'Fog over a lake at dusk, the reeds lit orange',
    href: '#still-water',
  },
]

/**
 * A studio site where type and work carry the page: the statement set to fill the width, the
 * newest project opening like a lens as it scrolls in, every project as a list whose picture
 * follows the pointer, a short about in plain sentences and contact as an address and links.
 * Two things move on purpose (the lens and the one button); nothing else does.
 */
function TemplateStudio({
  brand = 'Ostra',
  statement = 'We photograph\nrooms, roofs\nand weather',
  description = 'Ostra is a photography studio of two in Bergen. We photograph buildings, rooms and landscapes for architects, hotels and small museums.',
  projects = defaultProjects,
  email = 'hello@ostra.studio',
  className,
  ...props
}: TemplateStudioProps) {
  const id = React.useId()
  const featured = projects[0]
  return (
    <div
      data-slot="block-template-studio"
      className={cn('@container w-full bg-background text-foreground', className)}
      {...props}
    >
      <header className="mx-auto flex max-w-6xl items-baseline gap-x-6 px-6 pt-6">
        <a
          href="/"
          className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] rounded-sm font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {brand}
        </a>
        <nav aria-label="Main" className="ml-auto">
          <ul className="flex gap-x-5 text-sm">
            {[
              ['Work', `#${id}-work`],
              ['About', `#${id}-about`],
              ['Contact', `#${id}-contact`],
            ].map(([label, href]) => (
              <li key={label}>
                <a
                  href={href}
                  className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-6 pt-16 pb-12 @3xl:pt-24">
          <FitText as="h1" max={220} className="font-semibold leading-none tracking-tight">
            {statement}
          </FitText>
          <p className="mt-10 max-w-xl text-pretty text-lead text-muted-foreground @3xl:ml-auto">
            {description}
          </p>
        </section>

        {featured && (
          <figure className="mx-auto max-w-6xl px-6">
            <ApertureReveal shape="window" className="overflow-hidden rounded-sm">
              <img
                src={featured.image}
                alt={featured.alt}
                width={960}
                height={640}
                className="aspect-[3/2] w-full object-cover"
              />
            </ApertureReveal>
            <figcaption className="mt-3 flex flex-wrap justify-between gap-x-6 text-muted-foreground text-sm">
              <span className="text-foreground">{featured.title}</span>
              <span>{featured.meta}</span>
            </figcaption>
          </figure>
        )}

        <section
          id={`${id}-work`}
          aria-labelledby={`${id}-work-title`}
          className="mx-auto max-w-6xl px-6 pt-20 @3xl:pt-28"
        >
          <h2 id={`${id}-work-title`} className="text-heading">
            Work, 2023 to now
          </h2>
          <HoverImageList className="mt-6 border-t" imageClassName="w-72 aspect-[3/2]">
            {projects.map((project) => (
              <HoverImageListItem
                key={project.href}
                href={project.href}
                image={project.image}
                meta={project.meta}
              >
                {project.title}
              </HoverImageListItem>
            ))}
          </HoverImageList>
        </section>

        <section
          id={`${id}-about`}
          aria-labelledby={`${id}-about-title`}
          className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-8 px-6 pt-20 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] @3xl:pt-28"
        >
          <h2 id={`${id}-about-title`} className="text-heading">
            About
          </h2>
          <div className="max-w-2xl space-y-5 text-pretty text-lead">
            <p>
              We are two photographers. We take on about six projects a year, so we can wait for the
              right light instead of fixing it later.
            </p>
            <p className="text-muted-foreground">
              We are good at places: buildings, rooms, the weather over a coast. We are not a
              branding agency, and if someone else would suit you better we will say so and tell you
              who.
            </p>
            <RevealButton asChild reveal="curtain" revealLabel={email} size="lg" className="mt-3">
              <a href={`mailto:${email}`}>Start a project</a>
            </RevealButton>
          </div>
        </section>

        <Contact05
          id={`${id}-contact`}
          title="Write to us"
          email={email}
          description="We answer within two working days. Tell us what it is, where it will hang or be read, and when it has to be there."
          places={[]}
          links={[
            { label: 'Instagram', href: '#instagram' },
            { label: 'Are.na', href: '#arena' },
            { label: 'Prints', href: '#prints' },
          ]}
        />
      </main>

      <footer className="mx-auto flex max-w-6xl flex-wrap justify-between gap-x-6 gap-y-1 border-t px-6 py-6 text-muted-foreground text-sm">
        <p>© 2026 {brand}. Bergen, Norway.</p>
        <a href={`mailto:${email}`} className="underline-offset-4 hover:underline">
          {email}
        </a>
      </footer>
    </div>
  )
}

export { TemplateStudio }
