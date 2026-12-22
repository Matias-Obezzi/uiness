'use client'

import {
  BriefcaseIcon,
  CheckIcon,
  ClockIcon,
  FileTextIcon,
  GlobeIcon,
  MapPinIcon,
  XIcon,
} from 'lucide-react'
import * as React from 'react'
import { flushSync } from 'react-dom'
import { Button } from '@/components/ui/button'
import { Dropzone } from '@/components/ui/dropzone'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Stepper } from '@/components/ui/stepper'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

export interface CareersJob {
  title: string
  department: string
  /** A city, like `Lisbon`. */
  location: string
  /** Open to people working from anywhere. */
  remote?: boolean
  /** Like `Full time` or `Contract`. */
  type?: string
  /** A line like `Posted 3 days ago`. */
  posted?: React.ReactNode
}

export interface CareersJobSection {
  title: string
  /** Paragraphs above the list. */
  body?: React.ReactNode
  /** A bulleted list, each with a check. */
  items?: React.ReactNode[]
}

export interface CareersSalary {
  /** Bottom of the band, in whole units of the currency. */
  min: number
  /** Top of the band. */
  max: number
  /** ISO 4217 code, like `EUR`. */
  currency: string
  /** Years of experience at which offers reach the bottom and the top of the band. Default `[2, 10]`. */
  years?: [number, number]
}

export interface CareersQuestion {
  label: string
  /** A line under the label. */
  hint?: string
}

export interface CareersJobApplication {
  name: string
  email: string
  /** The web addresses given, split on spaces, commas or new lines. */
  links: string[]
  resume: File
  /** One answer per question, in order. */
  answers: string[]
}

export interface Careers02Labels {
  salary: string
  perYear: string
  apply: string
  applyTitle: string
  compensation: string
  experience: string
  /** `{years}` and `{amount}` are replaced. */
  estimate: string
  bandNote: string
  remote: string
  stepYou: string
  stepResume: string
  stepQuestions: string
  stepReview: string
  name: string
  email: string
  links: string
  linksPlaceholder: string
  optional: string
  resume: string
  resumePrompt: string
  removeResume: string
  required: string
  invalidEmail: string
  invalidLinks: string
  back: string
  next: string
  edit: string
  submit: string
  pending: string
  /** Shown when `onApply` throws without a message of its own. */
  error: string
  successTitle: string
  /** `{name}`, `{email}` and `{role}` are replaced. */
  successDescription: string
}

export interface Careers02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  job?: CareersJob
  /** The lead under the title. `null` hides it. */
  description?: React.ReactNode | null
  /** About the role, what you will do, what you bring: each a heading with text or a list. */
  sections?: CareersJobSection[]
  /** The pay band. `null` hides the compensation section and the range in the card. */
  salary?: CareersSalary | null
  /** Asked on the third step, each answer required. An empty list skips the step. */
  questions?: CareersQuestion[]
  /** Called with the application once every step passes. Return a promise to wait; throw to show an error. */
  onApply?: (application: CareersJobApplication) => void | Promise<void>
  /** Largest resume accepted, in bytes. Default 10 MB. */
  maxResumeSize?: number
  /** Locale of the money. Defaults to the browser's. */
  locale?: string
  labels?: Partial<Careers02Labels>
}

const defaultJob: CareersJob = {
  title: 'Senior Product Engineer',
  department: 'Engineering',
  location: 'Lisbon',
  remote: true,
  type: 'Full time',
  posted: 'Posted 3 days ago',
}

const defaultSections: CareersJobSection[] = [
  {
    title: 'About the role',
    body: (
      <p>
        You will join the editor team, five engineers and a designer who own the canvas thousands of
        teams plan their week on. We ship every day, write things down, and keep meetings rare.
      </p>
    ),
  },
  {
    title: 'What you will do',
    items: [
      'Take features from a rough sketch to a release, and measure what they changed.',
      'Make the editor fast on a five year old laptop and a cheap phone.',
      'Review code with care, and pair with whoever is stuck.',
      'Talk to customers every month, so you know who you build for.',
    ],
  },
  {
    title: 'What you bring',
    items: [
      'Five years or more building for the web, most of it with React and TypeScript.',
      'Care for accessibility, performance and the small details.',
      'Clear writing: a design doc, a pull request, a hard message.',
    ],
  },
  {
    title: 'Nice to have',
    items: ['Experience with real-time collaboration or CRDTs.', 'A side project you love.'],
  },
]

const defaultSalary: CareersSalary = { min: 95000, max: 135000, currency: 'EUR', years: [3, 10] }

const defaultQuestions: CareersQuestion[] = [
  {
    label: 'What would you want to build in your first 90 days?',
    hint: 'A few sentences is plenty.',
  },
]

const defaultLabels: Careers02Labels = {
  salary: 'Salary',
  perYear: 'a year',
  apply: 'Apply now',
  applyTitle: 'Apply for this role',
  compensation: 'Compensation',
  experience: 'Your years of experience',
  estimate: 'With {years} years, offers usually start near {amount}.',
  bandNote: 'One band for everyone at this level, wherever you live. Equity comes on top.',
  remote: 'Remote',
  stepYou: 'About you',
  stepResume: 'Resume',
  stepQuestions: 'Questions',
  stepReview: 'Review',
  name: 'Full name',
  email: 'Email',
  links: 'Links',
  linksPlaceholder: 'LinkedIn, GitHub or portfolio',
  optional: 'optional',
  resume: 'Resume',
  resumePrompt: 'Drop your resume here, or click to choose',
  removeResume: 'Remove resume',
  required: 'This field is required.',
  invalidEmail: 'Enter an email address like name@example.com.',
  invalidLinks: 'Use full addresses that start with https://.',
  back: 'Back',
  next: 'Continue',
  edit: 'Edit',
  submit: 'Send application',
  pending: 'Sending…',
  error: 'Your application did not go through. Try again in a moment.',
  successTitle: 'Application sent',
  successDescription:
    'Thanks, {name}. We will reply to {email} about the {role} role within a week.',
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))
const splitLinks = (text: string) => text.split(/[\s,]+/).filter(Boolean)
const isWebAddress = (link: string) => {
  try {
    return /^https?:$/.test(new URL(link).protocol)
  } catch {
    return false
  }
}
const formatSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`
const clamp = (n: number) => Math.min(1, Math.max(0, n))

/**
 * A job post: the role's sections in a readable column, a card beside them that stays in view
 * with the pay range and the apply button, a salary band where a slider for your experience
 * moves a marker to the offer you can expect, and an application in four steps (you, resume,
 * questions, review) that checks each step before the next and turns into a confirmation.
 */
function Careers02({
  job = defaultJob,
  description = 'Help thousands of teams plan their work, on an editor that feels instant.',
  sections = defaultSections,
  salary = defaultSalary,
  questions = defaultQuestions,
  onApply = () => wait(900),
  maxResumeSize = 10 * 1024 * 1024,
  locale,
  labels: labelsProp,
  className,
  ...props
}: Careers02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const formId = React.useId()
  const money = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: salary?.currency ?? 'EUR',
    maximumFractionDigits: 0,
  })

  const facts = [
    { icon: BriefcaseIcon, text: job.department },
    { icon: MapPinIcon, text: job.location },
    job.remote && { icon: GlobeIcon, text: labels.remote },
    job.type && { icon: ClockIcon, text: job.type },
  ].filter((fact) => !!fact)

  return (
    <section
      data-slot="block-careers-02"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-16 @3xl:py-24">
        <header className="max-w-3xl">
          <p className="mb-3 text-eyebrow text-muted-foreground uppercase">{job.department}</p>
          <h2 id={headingId} className="text-balance text-title">
            {job.title}
          </h2>
          {description != null && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}
          <ul className="mt-6 flex flex-wrap gap-2">
            {facts.map(({ icon: Icon, text }) => (
              <li
                key={text}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border bg-background px-3 text-muted-foreground text-sm"
              >
                <Icon aria-hidden className="size-3.5" />
                {text}
              </li>
            ))}
          </ul>
        </header>

        <div className="mt-12 grid items-start gap-10 @4xl:grid-cols-[minmax(0,1fr)_20rem] @4xl:gap-16">
          <aside className="rounded-2xl border bg-card p-6 shadow-sm @4xl:sticky @4xl:top-24 @4xl:col-start-2 @4xl:row-start-1">
            {salary && (
              <div>
                <p className="text-muted-foreground text-sm">{labels.salary}</p>
                <p className="mt-1 font-semibold text-subheading tabular-nums">
                  {money.format(salary.min)} – {money.format(salary.max)}
                </p>
                <p className="text-muted-foreground text-sm">{labels.perYear}</p>
              </div>
            )}
            <ul className={cn('flex flex-col gap-2.5 text-sm', salary && 'mt-5 border-t pt-5')}>
              {facts.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-2.5">
                  <Icon aria-hidden className="size-4 text-muted-foreground" />
                  {text}
                </li>
              ))}
            </ul>
            <a
              href={`#${formId}`}
              className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] mt-6 flex h-10 w-full items-center justify-center rounded-lg bg-primary px-5 font-medium text-primary-foreground text-sm outline-none transition-colors hover:bg-primary/90 focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              {labels.apply}
            </a>
            {job.posted != null && (
              <p className="mt-3 text-center text-caption text-muted-foreground">{job.posted}</p>
            )}
          </aside>

          <div className="flex min-w-0 flex-col gap-12 @4xl:col-start-1 @4xl:row-start-1">
            {sections.map((section) => (
              <div key={section.title}>
                <h3 className="text-heading">{section.title}</h3>
                {section.body != null && (
                  <div className="mt-4 flex flex-col gap-3 text-pretty text-muted-foreground leading-relaxed">
                    {section.body}
                  </div>
                )}
                {section.items && section.items.length > 0 && (
                  <ul className="mt-4 flex flex-col gap-3">
                    {section.items.map((item, i) => (
                      // biome-ignore lint/suspicious/noArrayIndexKey: items are static text in order
                      <li key={i} className="flex gap-3 text-pretty leading-relaxed">
                        <CheckIcon aria-hidden className="mt-1 size-4 shrink-0 text-primary" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}

            {salary && <SalaryBand salary={salary} money={money} labels={labels} />}

            <div id={formId} className="scroll-mt-24">
              <h3 className="text-heading">{labels.applyTitle}</h3>
              <ApplySteps
                role={job.title}
                questions={questions}
                onApply={onApply}
                maxResumeSize={maxResumeSize}
                labels={labels}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function SalaryBand({
  salary,
  money,
  labels,
}: {
  salary: CareersSalary
  money: Intl.NumberFormat
  labels: Careers02Labels
}) {
  const [from, to] = salary.years ?? [2, 10]
  const [years, setYears] = React.useState(Math.round((from + to) / 2))
  const labelId = React.useId()
  const amount =
    Math.round(
      (salary.min + clamp((years - from) / (to - from)) * (salary.max - salary.min)) / 1000,
    ) * 1000
  // The track runs a quarter of the band past each end, so the band reads as a part of a scale.
  const spread = salary.max - salary.min
  const at = (value: number) => ((value - salary.min + spread / 4) / (spread * 1.5)) * 100

  return (
    <div data-slot="careers-salary">
      <h3 className="text-heading">{labels.compensation}</h3>
      <div className="mt-6 rounded-2xl border bg-muted/30 p-6">
        <div aria-hidden className="relative pt-10 pb-7">
          <div className="h-2 rounded-full bg-muted" />
          <div
            className="absolute top-10 h-2 rounded-full bg-primary/30"
            style={{ left: `${at(salary.min)}%`, right: `${100 - at(salary.max)}%` }}
          />
          <div
            data-slot="careers-salary-marker"
            className="absolute top-3 flex -translate-x-1/2 flex-col items-center transition-[left] duration-(--duration-slow,300ms) ease-(--easing-emphasized,ease-out) motion-reduce:transition-none"
            style={{ left: `${at(amount)}%` }}
          >
            <span className="rounded-md bg-foreground px-2 py-0.5 font-medium text-background text-xs tabular-nums">
              {money.format(amount)}
            </span>
            <span className="mt-1 size-4 rounded-full border-2 border-background bg-primary shadow" />
          </div>
          <span
            className="absolute bottom-0 -translate-x-1/2 text-caption text-muted-foreground tabular-nums"
            style={{ left: `${at(salary.min)}%` }}
          >
            {money.format(salary.min)}
          </span>
          <span
            className="absolute bottom-0 -translate-x-1/2 text-caption text-muted-foreground tabular-nums"
            style={{ left: `${at(salary.max)}%` }}
          >
            {money.format(salary.max)}
          </span>
        </div>
        <div className="mt-6 flex items-center justify-between gap-4">
          <span id={labelId} className="font-medium text-sm">
            {labels.experience}
          </span>
          <span className="font-medium text-sm tabular-nums">{years}</span>
        </div>
        <Slider
          aria-labelledby={labelId}
          min={0}
          max={to + 5}
          value={[years]}
          onValueChange={([next]) => setYears(next ?? years)}
          className="mt-3"
        />
        <p aria-live="polite" className="mt-4 text-pretty text-sm">
          {fill(labels.estimate, { years, amount: money.format(amount) })}
        </p>
        <p className="mt-1 text-pretty text-muted-foreground text-sm">{labels.bandNote}</p>
      </div>
    </div>
  )
}

type Errors = Record<string, string | undefined>

function ApplySteps({
  role,
  questions,
  onApply,
  maxResumeSize,
  labels,
}: {
  role: string
  questions: CareersQuestion[]
  onApply: (application: CareersJobApplication) => void | Promise<void>
  maxResumeSize: number
  labels: Careers02Labels
}) {
  const base = React.useId()
  const idOf = (field: string) => `${base}-${field}`
  const [step, setStep] = React.useState(0)
  const [name, setName] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [links, setLinks] = React.useState('')
  const [resume, setResume] = React.useState<File | null>(null)
  const [answers, setAnswers] = React.useState<string[]>(() => questions.map(() => ''))
  const [errors, setErrors] = React.useState<Errors>({})
  const [status, setStatus] = React.useState<'idle' | 'pending' | 'sent'>('idle')
  const [failure, setFailure] = React.useState<string | null>(null)
  const headingRef = React.useRef<HTMLHeadingElement>(null)
  const doneRef = React.useRef<HTMLDivElement>(null)

  const steps = [
    { key: 'you', title: labels.stepYou },
    { key: 'resume', title: labels.stepResume },
    ...(questions.length > 0 ? [{ key: 'questions', title: labels.stepQuestions }] : []),
    { key: 'review', title: labels.stepReview },
  ]
  const current = steps[step]?.key

  React.useEffect(() => {
    if (status === 'sent') doneRef.current?.focus()
  }, [status])

  // Each new step announces itself by its heading, so render it first and then move the focus.
  const goTo = (next: number) => {
    flushSync(() => setStep(next))
    headingRef.current?.focus()
  }

  const check = (key: string | undefined) => {
    const next: Errors = {}
    if (key === 'you') {
      if (!name.trim()) next.name = labels.required
      if (!email.trim()) next.email = labels.required
      else if (!EMAIL.test(email.trim())) next.email = labels.invalidEmail
      if (!splitLinks(links).every(isWebAddress)) next.links = labels.invalidLinks
    }
    if (key === 'resume' && !resume) next.resume = labels.required
    if (key === 'questions')
      answers.forEach((answer, i) => {
        if (!answer.trim()) next[`q${i}`] = labels.required
      })
    return next
  }
  const clear = (field: string) => {
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (status === 'pending') return
    if (current !== 'review') {
      const next = check(current)
      setErrors(next)
      const first = Object.keys(next)[0]
      if (first) document.getElementById(idOf(first))?.focus()
      else goTo(step + 1)
      return
    }
    if (!resume) return
    setFailure(null)
    setStatus('pending')
    try {
      await onApply({
        name: name.trim(),
        email: email.trim(),
        links: splitLinks(links),
        resume,
        answers: answers.map((answer) => answer.trim()),
      })
      setStatus('sent')
    } catch (err) {
      setFailure(err instanceof Error && err.message ? err.message : labels.error)
      setStatus('idle')
    }
  }

  const describe = (field: string) => ({
    id: idOf(field),
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? `${idOf(field)}-error` : undefined,
  })
  const errorFor = (field: string) =>
    errors[field] ? (
      <p id={`${idOf(field)}-error`} className="text-destructive text-xs">
        {errors[field]}
      </p>
    ) : null

  if (status === 'sent') {
    return (
      <div
        ref={doneRef}
        tabIndex={-1}
        role="status"
        className="mt-6 flex items-start gap-4 rounded-2xl border bg-muted/40 p-6 outline-none duration-(--duration-slow,300ms) animate-in fade-in-0 zoom-in-95 motion-reduce:animate-none"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <CheckIcon aria-hidden className="size-5" />
        </span>
        <div>
          <p className="font-medium">{labels.successTitle}</p>
          <p className="mt-1 text-pretty text-muted-foreground text-sm">
            {fill(labels.successDescription, {
              name: name.trim().split(' ')[0] ?? name,
              email: email.trim(),
              role,
            })}
          </p>
        </div>
      </div>
    )
  }

  const review = [
    { step: 0, term: labels.name, value: name.trim() },
    { step: 0, term: labels.email, value: email.trim() },
    ...(splitLinks(links).length > 0
      ? [{ step: 0, term: labels.links, value: splitLinks(links).join(', ') }]
      : []),
    { step: 1, term: labels.resume, value: resume?.name ?? '' },
    ...questions.map((question, i) => ({ step: 2, term: question.label, value: answers[i] ?? '' })),
  ]

  return (
    <form
      noValidate
      onSubmit={submit}
      aria-label={`${labels.applyTitle}: ${role}`}
      className="mt-6 rounded-2xl border bg-card p-5 @md:p-6"
    >
      <Stepper value={step} onValueChange={goTo} steps={steps.map(({ title }) => ({ title }))} />
      <div
        key={current}
        className="mt-8 flex flex-col gap-5 duration-(--duration-normal,200ms) animate-in fade-in-0 slide-in-from-right-2 motion-reduce:animate-none"
      >
        <h4 ref={headingRef} tabIndex={-1} className="font-medium text-subheading outline-none">
          {steps[step]?.title}
        </h4>

        {current === 'you' && (
          <>
            <div className="grid gap-5 @md:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor={idOf('name')}>{labels.name}</Label>
                <Input
                  autoComplete="name"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value)
                    clear('name')
                  }}
                  className="h-10"
                  {...describe('name')}
                />
                {errorFor('name')}
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor={idOf('email')}>{labels.email}</Label>
                <Input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    clear('email')
                  }}
                  className="h-10"
                  {...describe('email')}
                />
                {errorFor('email')}
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor={idOf('links')}>
                {labels.links}
                <span className="font-normal text-muted-foreground">({labels.optional})</span>
              </Label>
              <Input
                inputMode="url"
                placeholder={labels.linksPlaceholder}
                value={links}
                onChange={(event) => {
                  setLinks(event.target.value)
                  clear('links')
                }}
                className="h-10"
                {...describe('links')}
              />
              {errorFor('links')}
            </div>
          </>
        )}

        {current === 'resume' && (
          <div className="flex flex-col gap-2">
            <span id={`${idOf('resume')}-label`} className="sr-only">
              {labels.resume}
            </span>
            {resume ? (
              <div className="flex items-center gap-3 rounded-lg border bg-background p-3">
                <FileTextIcon aria-hidden className="size-5 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-sm">{resume.name}</span>
                  <span className="text-caption text-muted-foreground">
                    {formatSize(resume.size)}
                  </span>
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={labels.removeResume}
                  onClick={() => {
                    setResume(null)
                    // The drop zone comes back in the file's place; keep the focus where the user was.
                    requestAnimationFrame(() => document.getElementById(idOf('resume'))?.focus())
                  }}
                >
                  <XIcon aria-hidden />
                </Button>
              </div>
            ) : (
              <Dropzone
                accept=".pdf,.doc,.docx"
                maxSize={maxResumeSize}
                preview={false}
                aria-labelledby={`${idOf('resume')}-label ${idOf('resume')}-prompt`}
                onFiles={([file]) => {
                  if (!file) return
                  setResume(file)
                  clear('resume')
                }}
                onRejected={([rejection]) => {
                  if (rejection) setErrors((prev) => ({ ...prev, resume: rejection.message }))
                }}
                className="aria-invalid:border-destructive"
                {...describe('resume')}
              >
                <FileTextIcon aria-hidden className="size-6 text-muted-foreground" />
                <span id={`${idOf('resume')}-prompt`} className="font-medium text-sm">
                  {labels.resumePrompt}
                </span>
              </Dropzone>
            )}
            {errorFor('resume')}
          </div>
        )}

        {current === 'questions' &&
          questions.map((question, i) => (
            <div key={question.label} className="flex flex-col gap-2">
              <Label htmlFor={idOf(`q${i}`)}>{question.label}</Label>
              {question.hint && (
                <p className="-mt-1 text-muted-foreground text-xs">{question.hint}</p>
              )}
              <Textarea
                rows={4}
                value={answers[i] ?? ''}
                onChange={(event) => {
                  const value = event.target.value
                  setAnswers((prev) => prev.map((answer, j) => (j === i ? value : answer)))
                  clear(`q${i}`)
                }}
                {...describe(`q${i}`)}
              />
              {errorFor(`q${i}`)}
            </div>
          ))}

        {current === 'review' && (
          <dl className="divide-y rounded-xl border">
            {review.map((row) => (
              <div key={row.term} className="flex items-start gap-4 p-4">
                <div className="min-w-0 flex-1">
                  <dt className="text-muted-foreground text-xs">{row.term}</dt>
                  <dd className="mt-1 whitespace-pre-line break-words text-sm">{row.value}</dd>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={`${labels.edit}: ${row.term}`}
                  onClick={() => goTo(row.step)}
                >
                  {labels.edit}
                </Button>
              </div>
            ))}
          </dl>
        )}

        {failure && (
          <p
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-destructive text-sm"
          >
            {failure}
          </p>
        )}

        <div className="flex items-center justify-between gap-3">
          {step > 0 ? (
            <Button type="button" variant="outline" onClick={() => goTo(step - 1)}>
              {labels.back}
            </Button>
          ) : (
            <span />
          )}
          <Button type="submit" loading={status === 'pending'}>
            {current === 'review'
              ? status === 'pending'
                ? labels.pending
                : labels.submit
              : labels.next}
          </Button>
        </div>
      </div>
    </form>
  )
}

export { Careers02 }
