'use client'

import { BookOpenIcon, CheckIcon, XIcon } from 'lucide-react'
import * as React from 'react'
import { AvatarGroup, type AvatarGroupItem } from '@/components/ui/avatar-group'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useInView } from '@/hooks/use-in-view'
import { cn } from '@/lib/utils'

export interface SampleIssue {
  title: string
  /** Under the title, like the date and reading time. */
  meta?: string
  sections: { heading: string; body: string }[]
}

export interface Newsletter05Labels {
  email: string
  placeholder: string
  submit: string
  pending: string
  /** Shown for an empty field or an address that does not look like one. */
  invalid: string
  /** Shown when `onSubscribe` throws without a message of its own. */
  error: string
  successTitle: string
  /** `{email}` is replaced with the address. */
  successDescription: string
  /** Opens the sample issue. */
  sample: string
  /** The button in the sample that goes back to the form. */
  sampleSubscribe: string
  dismiss: string
}

export interface Newsletter05Props extends Omit<React.ComponentProps<'div'>, 'title'> {
  /** The page the card floats over, usually an article. A sample essay by default. */
  children?: React.ReactNode
  title?: React.ReactNode
  description?: React.ReactNode | null
  /** Faces of a few readers beside the count. */
  readers?: AvatarGroupItem[]
  /** The line beside the faces. `null` hides the row. */
  readerCount?: React.ReactNode | null
  /** What the sample dialog shows. `null` hides the sample link. */
  sample?: SampleIssue | null
  /** How far down the page the card appears, as a CSS length from the top. Default `35%`. */
  trigger?: string
  /** Remembers a dismissal or a signup in localStorage under this name, so the card stays away. `null` forgets on reload. */
  storageKey?: string | null
  /** Called with the address. Return a promise to show the pending state; throw to show an error. */
  onSubscribe?: (email: string) => void | Promise<void>
  /** Called when the card is closed. */
  onDismiss?: () => void
  labels?: Partial<Newsletter05Labels>
}

const defaultReaders: AvatarGroupItem[] = [
  { name: 'Ada Lovelace' },
  { name: 'Grace Hopper' },
  { name: 'Alan Turing' },
  { name: 'Katherine Johnson' },
]

const defaultSample: SampleIssue = {
  title: 'Issue 64: The two-minute rule for design reviews',
  meta: 'Sunday, 4 min read',
  sections: [
    {
      heading: 'The idea',
      body: 'Every review opens with two minutes of silence while everyone reads the work. Comments start only after. It sounds odd and saves half the meeting.',
    },
    {
      heading: 'The tool',
      body: 'A shared checklist of five questions pinned to the top of every design file, so feedback lands on the same things each time.',
    },
    {
      heading: 'The link',
      body: 'A short history of the crit, from architecture schools to product teams, and what got lost on the way.',
    },
  ],
}

const defaultLabels: Newsletter05Labels = {
  email: 'Email address',
  placeholder: 'you@example.com',
  submit: 'Subscribe',
  pending: 'Subscribing…',
  invalid: 'Enter an email address like name@example.com.',
  error: 'Something went wrong. Try again in a moment.',
  successTitle: 'Thanks for subscribing',
  successDescription: 'Look for a confirmation email at {email}.',
  sample: 'Read a sample issue',
  sampleSubscribe: 'Subscribe',
  dismiss: 'Close',
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

function readClosed(key: string | null) {
  if (!key) return false
  try {
    return window.localStorage.getItem(key) === '1'
  } catch {
    return false
  }
}

function writeClosed(key: string | null) {
  if (!key) return
  try {
    window.localStorage.setItem(key, '1')
  } catch {
    // Without storage the card comes back on the next visit, which is fine.
  }
}

/**
 * A signup card that slides up from the corner once the reader is a third of the way down the
 * page, and stays pinned there while they read. It shows a few readers' faces and a sample
 * issue in a dialog. Closing it or subscribing is remembered, so it does not come back.
 * Wrap the article in it; the card never covers anything until the reader is invested.
 */
function Newsletter05({
  children,
  title = 'Enjoying this? Get the next one by email',
  description = 'One idea, one tool and one link, every Sunday.',
  readers = defaultReaders,
  readerCount = 'Join 12,400 readers',
  sample = defaultSample,
  trigger = '35%',
  storageKey = 'newsletter-05',
  onSubscribe = () => wait(700),
  onDismiss,
  labels: labelsProp,
  className,
  ...props
}: Newsletter05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const emailId = React.useId()
  const errorId = React.useId()
  const root = React.useRef<HTMLDivElement>(null)
  const marker = React.useRef<HTMLSpanElement>(null)
  const input = React.useRef<HTMLInputElement>(null)
  const toForm = React.useRef(false)
  // The marker runs from the trigger to the end of the page, so a jump past the trigger (an
  // anchor, the End key) still counts. Reached once it enters the top half of the screen.
  const reached = useInView(marker, { amount: 0, margin: '0px 0px -50% 0px' })
  const [closed, setClosed] = React.useState(false)
  const [sampleOpen, setSampleOpen] = React.useState(false)
  const [email, setEmail] = React.useState('')
  const [status, setStatus] = React.useState<'idle' | 'pending' | 'done'>('idle')
  const [error, setError] = React.useState<string | null>(null)
  const [subscriber, setSubscriber] = React.useState('')
  const open = reached && !closed

  // Read after mount so the server and the first client render agree, before paint so a
  // remembered card never flashes.
  React.useLayoutEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads storage before paint, see above
    if (readClosed(storageKey)) setClosed(true)
  }, [storageKey])

  const dismiss = () => {
    writeClosed(storageKey)
    // The card is going away: keep focus on the page instead of dropping it to the body.
    if (root.current?.querySelector('aside')?.contains(document.activeElement)) root.current.focus()
    setClosed(true)
    onDismiss?.()
  }

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (status === 'pending') return
    const value = email.trim()
    if (!EMAIL.test(value)) {
      setError(labels.invalid)
      input.current?.focus()
      return
    }
    setError(null)
    setStatus('pending')
    try {
      await onSubscribe(value)
      writeClosed(storageKey)
      setSubscriber(value)
      setStatus('done')
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : labels.error)
      setStatus('idle')
    }
  }

  return (
    <div
      ref={root}
      tabIndex={-1}
      data-slot="block-newsletter-05"
      className={cn('@container relative w-full outline-none', className)}
      {...props}
    >
      {children ?? <SampleArticle />}
      <span
        ref={marker}
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0"
        style={{ top: trigger }}
      />
      {/* A zero-height sticky row: the card rides the bottom of the screen while the page is
          in view, and rests at its end once the reader scrolls past. */}
      <div className="pointer-events-none sticky bottom-0 h-0">
        <aside
          aria-labelledby={headingId}
          data-slot="newsletter-floating-card"
          data-state={open ? 'open' : 'closed'}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && !sampleOpen) dismiss()
          }}
          className={cn(
            'pointer-events-auto absolute right-4 bottom-4 w-[min(23rem,calc(100%-2rem))] rounded-2xl border bg-popover p-5 text-popover-foreground shadow-2xl',
            'transition-[opacity,translate,visibility] duration-(--duration-slower,500ms) ease-(--easing-emphasized,cubic-bezier(0.16,1,0.3,1)) motion-reduce:transition-none',
            'data-[state=closed]:invisible data-[state=closed]:translate-y-6 data-[state=closed]:opacity-0',
          )}
        >
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={labels.dismiss}
            onClick={dismiss}
            className="absolute top-2 right-2 size-8 text-muted-foreground"
          >
            <XIcon aria-hidden />
          </Button>

          {readerCount != null && (
            <div className="mb-3 flex items-center gap-2 pr-8">
              <AvatarGroup items={readers} max={4} tooltips={false} />
              <p className="text-caption text-muted-foreground">{readerCount}</p>
            </div>
          )}
          <h2 id={headingId} className="pr-8 font-semibold text-base leading-snug">
            {title}
          </h2>
          {description != null && (
            <p className="mt-1 text-muted-foreground text-sm">{description}</p>
          )}

          <div aria-live="polite" className="mt-4">
            {status === 'done' ? (
              <div className="flex items-start gap-3 duration-(--duration-slow,300ms) animate-in fade-in-0 zoom-in-95 motion-reduce:animate-none">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <CheckIcon aria-hidden className="size-4" />
                </span>
                <div className="min-w-0 text-sm">
                  <p className="font-medium">{labels.successTitle}</p>
                  <p className="mt-0.5 break-words text-muted-foreground">
                    {labels.successDescription.replace('{email}', subscriber)}
                  </p>
                </div>
              </div>
            ) : (
              <form noValidate onSubmit={submit} className="flex flex-col gap-2">
                <Label htmlFor={emailId} className="sr-only">
                  {labels.email}
                </Label>
                <div className="flex gap-2">
                  <Input
                    ref={input}
                    id={emailId}
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      if (error) setError(null)
                    }}
                    placeholder={labels.placeholder}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? errorId : undefined}
                    className="min-w-0 flex-1 bg-background"
                  />
                  <Button type="submit" loading={status === 'pending'}>
                    {status === 'pending' ? labels.pending : labels.submit}
                  </Button>
                </div>
                {error && (
                  <p id={errorId} role="alert" className="text-destructive text-sm">
                    {error}
                  </p>
                )}
              </form>
            )}
          </div>

          {sample && status !== 'done' && (
            <Dialog open={sampleOpen} onOpenChange={setSampleOpen}>
              <DialogTrigger asChild>
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  className="mt-2 h-auto px-0 has-[>svg]:px-0"
                >
                  <BookOpenIcon aria-hidden />
                  {labels.sample}
                </Button>
              </DialogTrigger>
              <DialogContent
                onCloseAutoFocus={(e) => {
                  // Back to the form when the reader came out of the sample to subscribe.
                  if (!toForm.current) return
                  toForm.current = false
                  e.preventDefault()
                  input.current?.focus()
                }}
              >
                <DialogHeader>
                  <DialogTitle className="leading-snug">{sample.title}</DialogTitle>
                  {sample.meta && <DialogDescription>{sample.meta}</DialogDescription>}
                </DialogHeader>
                <DialogBody>
                  <div className="flex flex-col gap-4">
                    {sample.sections.map((section) => (
                      <section key={section.heading}>
                        <h3 className="text-eyebrow text-muted-foreground uppercase">
                          {section.heading}
                        </h3>
                        <p className="mt-1 text-pretty text-sm leading-relaxed">{section.body}</p>
                      </section>
                    ))}
                  </div>
                </DialogBody>
                <DialogFooter>
                  <Button
                    type="button"
                    onClick={() => {
                      toForm.current = true
                      setSampleOpen(false)
                    }}
                  >
                    {labels.sampleSubscribe}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </aside>
      </div>
    </div>
  )
}

/** A short essay to scroll through, so the card has a page to appear over. */
function SampleArticle() {
  return (
    <article className="mx-auto max-w-2xl px-6 py-16 @3xl:py-24">
      <p className="text-eyebrow text-muted-foreground uppercase">Essay</p>
      <h2 className="mt-3 text-balance text-title">Why good tools feel slow at first</h2>
      <div className="mt-8 flex flex-col gap-5 text-pretty text-lg text-muted-foreground leading-relaxed">
        <p>
          The first week with a serious tool is humbling. Shortcuts you do not know yet, panels you
          cannot find, a vocabulary that assumes you were already there.
        </p>
        <p>
          Then something turns. The keys find your fingers, the panels fold into habit, and the tool
          goes quiet. You stop operating it and start working through it.
        </p>
        <p>
          That quiet is the whole point. A tool that is easy on day one often stays shallow on day
          one hundred, because everything it can do has to fit on the first screen.
        </p>
        <p>
          The trick for the people building these tools is to make the first week shorter without
          making the hundredth day poorer. Defaults that are good enough, depth that waits.
        </p>
        <p>
          Look at the tools people defend in long forum threads. Few of them were easy to start.
          Almost all of them got out of the way once learned, and stayed out of the way for years.
        </p>
        <p>
          Their makers resisted the urge to put everything on the first screen. They trusted that
          people who need a feature will go looking for it, and made sure it was there when they
          did.
        </p>
        <p>
          Progressive disclosure is the usual answer, and it works when the layers follow the order
          people actually learn in, not the order the features were shipped.
        </p>
        <p>
          The best test is simple. Watch someone in their second month. If they still reach for the
          menu, the tool has not finished teaching them.
        </p>
      </div>
    </article>
  )
}

export { Newsletter05 }
