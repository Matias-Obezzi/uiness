'use client'

import { ArrowRightIcon, CheckIcon, PencilIcon } from 'lucide-react'
import * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireError,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSubmit,
  QuestionnaireTitle,
  type QuestionnaireValues,
} from '@/components/ui/questionnaire'
import { Stepper } from '@/components/ui/stepper'
import { cn } from '@/lib/utils'

export interface Waitlist05Application {
  email: string
  role: string
  teamSize: string
  useCases: string[]
  /** What they would build first. Empty when skipped. */
  firstProject: string
}

export interface Waitlist05Labels {
  emailTitle: string
  emailDescription: string
  email: string
  placeholder: string
  continue: string
  /** Shown for an empty field or an address that does not look like one. */
  invalid: string
  /** Shown when `onApply` throws without a message of its own. */
  error: string
  /** Beside the address while answering, to go back and change it. */
  changeEmail: string
  role: string
  teamSize: string
  useCases: string
  firstProject: string
  firstProjectPlaceholder: string
  submit: string
  pending: string
  reviewTitle: string
  /** `{email}` is replaced with the address. */
  reviewDescription: string
  applied: string
  inReview: string
  access: string
  accessDescription: string
}

export interface Waitlist05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The small pill above the heading. `null` hides it. */
  badge?: React.ReactNode | null
  title?: React.ReactNode
  description?: React.ReactNode | null
  /** What early access brings, one line each. */
  perks?: string[]
  /** The choices for each question. */
  roles?: string[]
  teamSizes?: string[]
  useCases?: string[]
  /** When to expect an answer, under "In review". */
  reviewTime?: string
  /** Called with the answers. Return a promise to show the pending state; throw to show an error. */
  onApply?: (application: Waitlist05Application) => void | Promise<void>
  labels?: Partial<Waitlist05Labels>
}

const defaultLabels: Waitlist05Labels = {
  emailTitle: 'Start with your work email',
  emailDescription: 'Four quick questions follow. It takes about a minute.',
  email: 'Work email',
  placeholder: 'you@company.com',
  continue: 'Start application',
  invalid: 'Enter an email address like name@company.com.',
  error: 'We could not send your application. Try again in a moment.',
  changeEmail: 'Change',
  role: 'What best describes your role?',
  teamSize: 'How big is your team?',
  useCases: 'What would you use Atlas for?',
  firstProject: 'What would you build first?',
  firstProjectPlaceholder: 'A dashboard for our support queue…',
  submit: 'Send application',
  pending: 'Sending…',
  reviewTitle: 'You’re in review',
  reviewDescription: 'Thanks for applying. We’ll reply to {email}.',
  applied: 'Application sent',
  inReview: 'In review',
  access: 'Access granted',
  accessDescription: 'Your invite arrives by email.',
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/**
 * An application for a gated beta, in three acts. The address comes first, so a lead is never
 * lost to a long form; then a few questions, one at a time, with a progress bar and letter keys
 * for the choices; then an "in review" card with where the application stands and when to
 * expect an answer. Focus moves to each new heading as the card changes.
 */
function Waitlist05({
  badge = 'Early access',
  title = 'Apply to build with Atlas',
  description = 'We’re letting teams in by hand while we polish the edges, so we can help each one ship something real.',
  perks = [
    'A private Slack channel with the people who build it',
    'Unlimited projects, free until launch',
    'Your feature requests at the top of the pile',
  ],
  roles = ['Engineering', 'Design', 'Product', 'Founder', 'Something else'],
  teamSizes = ['Just me', '2 to 10', '11 to 50', 'More than 50'],
  useCases = ['Internal tools', 'Customer portals', 'Dashboards', 'Automations'],
  reviewTime = 'Most teams hear back within two days.',
  onApply = () => wait(800),
  labels: labelsProp,
  className,
  ...props
}: Waitlist05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const emailId = React.useId()
  const errorId = React.useId()
  const [step, setStep] = React.useState<'email' | 'questions' | 'review'>('email')
  const [email, setEmail] = React.useState('')
  const [answers, setAnswers] = React.useState<QuestionnaireValues>({})
  const [pending, setPending] = React.useState(false)
  // The questions stay mounted once started, so going back to the address keeps the answers.
  const [started, setStarted] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const input = React.useRef<HTMLInputElement>(null)
  const review = React.useRef<HTMLHeadingElement>(null)
  const questions = React.useRef<HTMLDivElement>(null)
  const moved = React.useRef(false)

  // Focus follows the card from one act to the next, but not on the first render.
  React.useEffect(() => {
    if (!moved.current) return
    if (step === 'review') review.current?.focus()
    if (step === 'email') input.current?.focus()
    if (step !== 'questions') return
    // A frame later: on the first start the questions only show once they have registered.
    const frame = requestAnimationFrame(() => {
      const item = questions.current?.querySelector('fieldset:not([hidden])')
      const target =
        item?.querySelector<HTMLElement>('input:checked') ??
        item?.querySelector<HTMLElement>('input') ??
        item?.querySelector<HTMLElement>('legend')
      target?.focus()
    })
    return () => cancelAnimationFrame(frame)
  }, [step])

  const go = (next: typeof step) => {
    moved.current = true
    setError(null)
    setStep(next)
  }

  const start = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!EMAIL.test(email.trim())) {
      setError(labels.invalid)
      input.current?.focus()
      return
    }
    setStarted(true)
    go('questions')
  }

  const apply = async (values: QuestionnaireValues) => {
    if (pending) return
    setAnswers(values)
    setError(null)
    setPending(true)
    try {
      await onApply({
        email: email.trim(),
        role: String(values.role ?? ''),
        teamSize: String(values.teamSize ?? ''),
        useCases: Array.isArray(values.useCases) ? values.useCases : [],
        firstProject: String(values.firstProject ?? '').trim(),
      })
      go('review')
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : labels.error)
    } finally {
      setPending(false)
    }
  }

  const choices = (options: string[]) => (
    <QuestionnaireChoices className="@md:grid-cols-2">
      {options.map((option) => (
        <QuestionnaireChoice key={option} value={option}>
          {option}
        </QuestionnaireChoice>
      ))}
    </QuestionnaireChoices>
  )

  return (
    <section
      data-slot="block-waitlist-05"
      data-state={step}
      aria-labelledby={headingId}
      className={cn('@container relative isolate w-full overflow-hidden', className)}
      {...props}
    >
      <div
        aria-hidden
        className="absolute top-0 right-0 -z-10 aspect-square w-[40rem] max-w-full translate-x-1/3 -translate-y-1/3 rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklch,var(--primary)_14%,transparent),transparent)]"
      />
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 @md:px-6 @4xl:grid-cols-[1fr_1.15fr] @4xl:gap-16 @3xl:py-24">
        <div className="@4xl:pt-6">
          {badge != null && (
            <Badge variant="outline" className="mb-5 px-3 py-1">
              {badge}
            </Badge>
          )}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description != null && (
            <p className="mt-4 max-w-lg text-pretty text-lead text-muted-foreground">
              {description}
            </p>
          )}
          {perks.length > 0 && (
            <ul className="mt-8 grid gap-3">
              {perks.map((perk) => (
                <li key={perk} className="flex items-start gap-3">
                  <span
                    aria-hidden
                    className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"
                  >
                    <CheckIcon className="size-3" strokeWidth={3} />
                  </span>
                  <span className="text-pretty">{perk}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div
          data-slot="waitlist-application"
          className="min-h-[26rem] rounded-3xl border bg-card p-6 shadow-xl ring-1 ring-foreground/5 @md:p-8"
        >
          {step === 'email' && (
            <form noValidate onSubmit={start} className="flex flex-col">
              <h3 className="font-semibold text-xl">{labels.emailTitle}</h3>
              <p className="mt-1 text-muted-foreground text-sm">{labels.emailDescription}</p>
              <Label htmlFor={emailId} className="mt-8 mb-2">
                {labels.email}
              </Label>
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
                className="h-10"
              />
              {error && (
                <p id={errorId} role="alert" className="mt-2 text-destructive text-sm">
                  {error}
                </p>
              )}
              <Button type="submit" size="lg" className="group/submit mt-6 self-start">
                {labels.continue}
                <ArrowRightIcon
                  aria-hidden
                  className="transition-transform duration-(--duration-fast,150ms) group-hover/submit:translate-x-0.5"
                />
              </Button>
            </form>
          )}

          {started && (
            <div ref={questions} hidden={step !== 'questions'}>
              <p className="mb-6 flex items-center gap-2 text-muted-foreground text-sm">
                <span className="min-w-0 truncate">{email.trim()}</span>
                <button
                  type="button"
                  onClick={() => go('email')}
                  className="relative inline-flex shrink-0 items-center gap-1 rounded-sm font-medium text-foreground underline-offset-4 outline-none after:absolute after:-inset-x-2 after:-inset-y-3 hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  <PencilIcon aria-hidden className="size-3.5" />
                  {labels.changeEmail}
                </button>
              </p>
              <Questionnaire
                onSubmit={(values) => void apply(values)}
                labels={{ submit: labels.submit }}
              >
                <QuestionnaireProgress />
                <QuestionnaireItem name="role" required>
                  <QuestionnaireTitle>{labels.role}</QuestionnaireTitle>
                  {choices(roles)}
                  <QuestionnaireError />
                </QuestionnaireItem>
                <QuestionnaireItem name="teamSize" required>
                  <QuestionnaireTitle>{labels.teamSize}</QuestionnaireTitle>
                  {choices(teamSizes)}
                  <QuestionnaireError />
                </QuestionnaireItem>
                <QuestionnaireItem name="useCases" required multiple>
                  <QuestionnaireTitle>{labels.useCases}</QuestionnaireTitle>
                  {choices(useCases)}
                  <QuestionnaireError />
                </QuestionnaireItem>
                <QuestionnaireItem name="firstProject">
                  <QuestionnaireTitle>{labels.firstProject}</QuestionnaireTitle>
                  <QuestionnaireInput placeholder={labels.firstProjectPlaceholder} />
                </QuestionnaireItem>
                {error && (
                  <p role="alert" className="text-destructive text-sm">
                    {error}
                  </p>
                )}
                <QuestionnaireActions>
                  <QuestionnairePrevious />
                  <QuestionnaireNext className="ml-auto" />
                  <QuestionnaireSubmit loading={pending} className="ml-auto">
                    {pending ? labels.pending : labels.submit}
                  </QuestionnaireSubmit>
                </QuestionnaireActions>
              </Questionnaire>
            </div>
          )}

          {step === 'review' && (
            <div className="duration-(--duration-slow,300ms) animate-in fade-in-0 slide-in-from-bottom-2 motion-reduce:animate-none">
              <h3
                ref={review}
                tabIndex={-1}
                className="rounded-sm font-semibold text-2xl tracking-tight outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {labels.reviewTitle}
              </h3>
              <p className="mt-1 break-words text-muted-foreground">
                {labels.reviewDescription.replace('{email}', email.trim())}
              </p>
              <Stepper
                orientation="vertical"
                value={1}
                className="mt-8"
                steps={[
                  {
                    title: labels.applied,
                    description: [answers.role, answers.teamSize].filter(Boolean).join(' · '),
                  },
                  {
                    title: labels.inReview,
                    description: reviewTime,
                    icon: (
                      <span className="relative flex size-2.5">
                        <span className="absolute inset-0 animate-ping rounded-full bg-primary/60 motion-reduce:animate-none" />
                        <span className="relative size-2.5 rounded-full bg-primary" />
                      </span>
                    ),
                  },
                  { title: labels.access, description: labels.accessDescription },
                ]}
              />
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export { Waitlist05 }
