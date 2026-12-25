'use client'

import {
  ChevronDownIcon,
  CreditCardIcon,
  RocketIcon,
  ShieldCheckIcon,
  UsersIcon,
} from 'lucide-react'
import * as React from 'react'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface FaqItem {
  question: string
  /** Any React node. Only plain-string answers go into the JSON-LD. */
  answer: React.ReactNode
}

export interface FaqCategory {
  title: string
  icon?: React.ReactNode
  items: FaqItem[]
}

export interface Faq02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** An optional small line above the heading. Off unless you pass one. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  /** The lead under the heading. `null` hides it. */
  description?: React.ReactNode | null
  categories?: FaqCategory[]
  /** Names the category list for screen readers. */
  navLabel?: string
  /** Also print the questions as schema.org `FAQPage` JSON-LD, for search results. Default false. */
  jsonLd?: boolean
}

const defaultCategories: FaqCategory[] = [
  {
    title: 'Getting started',
    icon: <RocketIcon />,
    items: [
      {
        question: 'How long does setup take?',
        answer:
          'About five minutes. Connect your repository, pick a region and your first deploy starts on its own.',
      },
      {
        question: 'Do I need to change my code?',
        answer:
          'No. We detect the framework and build it the way its docs say. A config file is only needed for unusual setups.',
      },
      {
        question: 'Can I import from another provider?',
        answer:
          'Yes. The importer copies projects, domains and environment variables, and leaves the old ones running until you switch.',
      },
    ],
  },
  {
    title: 'Billing',
    icon: <CreditCardIcon />,
    items: [
      {
        question: 'Is there a free plan?',
        answer: 'Yes, free forever for up to three projects, with no credit card needed.',
      },
      {
        question: 'How are seats counted?',
        answer:
          'Only people who deployed or edited something in the month count. Viewers and guests are free.',
      },
      {
        question: 'Can I pay yearly?',
        answer:
          'Yes, yearly plans get two months free. Switch from the billing page at any time; the rest of the month is credited.',
      },
    ],
  },
  {
    title: 'Data and security',
    icon: <ShieldCheckIcon />,
    items: [
      {
        question: 'Where is my data stored?',
        answer:
          'In the EU or the US, your choice, encrypted at rest and in transit. Backups stay in the same region.',
      },
      {
        question: 'Do you support single sign-on?',
        answer:
          'SAML and OIDC single sign-on come with every Business plan, with SCIM provisioning.',
      },
      {
        question: 'Are you SOC 2 compliant?',
        answer:
          'Yes, SOC 2 Type II, renewed every year. The report is available under NDA from the trust page.',
      },
    ],
  },
  {
    title: 'Teams',
    icon: <UsersIcon />,
    items: [
      {
        question: 'Can I limit who deploys to production?',
        answer:
          'Yes. Roles decide who can deploy where, and production deploys can require an approval.',
      },
      {
        question: 'How do I move a project between teams?',
        answer:
          'From the project settings. Domains, history and variables move with it; nothing is redeployed.',
      },
    ],
  },
]

/** Share of the viewport from the top past which a section counts as the one being read. */
const READ_AT = 0.3

/**
 * A help center page: categories on the left, their questions on the right. The category being
 * read is marked in the list as the page scrolls, and a click there scrolls to it and moves focus
 * to its heading. When narrow, the list becomes a row of chips stuck to the top. With `jsonLd`
 * the questions are also printed as `FAQPage` structured data.
 */
function Faq02({
  eyebrow,
  title = 'Frequently asked questions',
  description = 'Answers about setup, billing, security and teams. Pick a topic or scroll through them all.',
  categories = defaultCategories,
  navLabel = 'Topics',
  jsonLd = false,
  className,
  ...props
}: Faq02Props) {
  const headingId = React.useId()
  const reduced = useReducedMotion()
  const [active, setActive] = React.useState(0)
  const sections = React.useRef<(HTMLElement | null)[]>([])
  const chips = React.useRef<HTMLUListElement>(null)

  // The section being read: the last one whose top has passed the reading line.
  React.useEffect(() => {
    const update = () => {
      const line = window.innerHeight * READ_AT
      let at = 0
      sections.current.forEach((el, i) => {
        if (el && el.getBoundingClientRect().top <= line) at = i
      })
      setActive(at)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  // In the narrow row of chips, keep the active one in view. Only the row scrolls, not the page.
  React.useEffect(() => {
    const row = chips.current
    const chip = row?.children[active] as HTMLElement | undefined
    if (row && chip && row.scrollWidth > row.clientWidth)
      row.scrollTo({ left: chip.offsetLeft - 24, behavior: reduced ? 'auto' : 'smooth' })
  }, [active, reduced])

  const go = (i: number) => {
    const heading = sections.current[i]?.querySelector('h3')
    heading?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
    heading?.focus({ preventScroll: true })
    setActive(i)
  }

  const structured = jsonLd
    ? JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: categories.flatMap((c) =>
          c.items
            .filter((item) => typeof item.answer === 'string')
            .map((item) => ({
              '@type': 'Question',
              name: item.question,
              acceptedAnswer: { '@type': 'Answer', text: item.answer },
            })),
        ),
        // A `</script>` inside an answer would end the tag early.
      }).replace(/</g, '\\u003c')
    : null

  return (
    <section
      data-slot="block-faq-02"
      aria-labelledby={headingId}
      className={cn('@container relative w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-16 @3xl:py-24">
        <div className="max-w-2xl">
          {eyebrow != null && (
            <p className="mb-3 text-eyebrow text-muted-foreground uppercase">{eyebrow}</p>
          )}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description != null && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}
        </div>

        <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-8 @3xl:mt-14 @3xl:grid-cols-[14rem_minmax(0,1fr)] @3xl:gap-16">
          <nav
            aria-label={navLabel}
            className="sticky top-0 z-10 -mx-6 bg-background/85 px-6 py-3 backdrop-blur @3xl:top-24 @3xl:mx-0 @3xl:self-start @3xl:bg-transparent @3xl:p-0 @3xl:backdrop-blur-none"
          >
            <ul
              ref={chips}
              className="flex gap-2 overflow-x-auto [scrollbar-width:none] @3xl:flex-col @3xl:gap-1 @3xl:overflow-visible"
            >
              {categories.map((category, i) => (
                <li key={category.title} className="shrink-0">
                  <a
                    href={`#${headingId}-${i}`}
                    aria-current={i === active ? 'true' : undefined}
                    onClick={(e) => {
                      e.preventDefault()
                      go(i)
                    }}
                    className={cn(
                      'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] flex items-center gap-2.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-muted-foreground text-sm outline-none transition-colors duration-(--duration-normal,200ms) hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-reduce:transition-none @3xl:rounded-lg @3xl:border-transparent @3xl:px-3 @3xl:py-2',
                      'aria-[current]:border-primary aria-[current]:bg-primary aria-[current]:text-primary-foreground @3xl:aria-[current]:border-transparent @3xl:aria-[current]:bg-muted @3xl:aria-[current]:text-foreground',
                      // A bar at the left edge marks the active topic in the wide layout.
                      '@3xl:before:absolute @3xl:before:inset-y-2 @3xl:before:-left-px @3xl:before:w-0.5 @3xl:before:scale-y-0 @3xl:before:rounded-full @3xl:before:bg-primary @3xl:before:transition-transform @3xl:before:duration-(--duration-normal,200ms) @3xl:aria-[current]:before:scale-y-100 motion-reduce:before:transition-none',
                    )}
                  >
                    {category.icon && (
                      <span aria-hidden className="hidden @3xl:flex [&_svg]:size-4">
                        {category.icon}
                      </span>
                    )}
                    <span className="flex-1">{category.title}</span>
                    <span className="hidden text-muted-foreground text-xs tabular-nums @3xl:inline">
                      {category.items.length}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex flex-col gap-12 [interpolate-size:allow-keywords]">
            {categories.map((category, i) => (
              <section
                key={category.title}
                ref={(el) => {
                  sections.current[i] = el
                }}
                aria-labelledby={`${headingId}-${i}`}
              >
                <h3
                  id={`${headingId}-${i}`}
                  tabIndex={-1}
                  className="flex scroll-mt-24 items-center gap-2.5 font-semibold text-lg outline-none"
                >
                  {category.icon && (
                    <span
                      aria-hidden
                      className="flex size-8 items-center justify-center rounded-lg bg-muted [&_svg]:size-4"
                    >
                      {category.icon}
                    </span>
                  )}
                  {category.title}
                </h3>
                <div className="mt-4 border-t">
                  {category.items.map((item) => (
                    <details
                      key={item.question}
                      className="group border-b details-content:h-0 details-content:overflow-clip details-content:transition-[height,content-visibility] details-content:duration-(--duration-slow,300ms) details-content:ease-emphasized details-content:[transition-behavior:allow-discrete] open:details-content:h-auto motion-reduce:details-content:transition-none"
                    >
                      <summary className="-mx-2 flex cursor-pointer list-none items-center justify-between gap-6 rounded-lg px-2 py-4 text-left font-medium outline-none transition-colors hover:text-foreground/80 focus-visible:ring-[3px] focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
                        {item.question}
                        <ChevronDownIcon
                          aria-hidden
                          className="size-4 shrink-0 text-muted-foreground transition-transform duration-(--duration-slow,300ms) ease-emphasized group-open:rotate-180 motion-reduce:transition-none"
                        />
                      </summary>
                      <div className="pr-10 pb-5 text-muted-foreground text-pretty">
                        {item.answer}
                      </div>
                    </details>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      </div>
      {structured && (
        <script
          type="application/ld+json"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON built from the questions passed in, with `<` escaped so it cannot close the tag
          dangerouslySetInnerHTML={{ __html: structured }}
        />
      )}
    </section>
  )
}

export { Faq02 }
