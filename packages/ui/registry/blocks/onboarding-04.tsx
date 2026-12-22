'use client'

import {
  BarChart3Icon,
  BookOpenIcon,
  BugIcon,
  CalendarRangeIcon,
  CodeIcon,
  FileTextIcon,
  HomeIcon,
  InboxIcon,
  KanbanSquareIcon,
  type LucideIcon,
  MegaphoneIcon,
  MessagesSquareIcon,
  PaletteIcon,
  ShieldCheckIcon,
  SparklesIcon,
  TargetIcon,
  UserIcon,
  UsersIcon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSubmit,
  QuestionnaireTitle,
  type QuestionnaireValues,
} from '@/components/ui/questionnaire'
import { cn } from '@/lib/utils'

/** A part of the workspace an answer adds: a sidebar entry and a tile on its home. */
export interface WorkspaceFeature {
  label: string
  icon?: LucideIcon
}

export interface QuizOption {
  value: string
  label: string
  description?: string
  icon?: LucideIcon
  /** What picking this adds to the workspace preview. */
  adds?: WorkspaceFeature[]
}

export interface QuizQuestion {
  /** The key of the answer. */
  name: string
  title: string
  description?: string
  /** Any number of options can be picked. */
  multiple?: boolean
  options: QuizOption[]
}

export interface Onboarding04Labels {
  preview: string
  previewEmpty: string
  doneTitle: string
  doneDescription: string
  open: string
  restart: string
}

export interface Onboarding04Props extends React.ComponentProps<'section'> {
  questions?: QuizQuestion[]
  /** Shown at the top of the preview. */
  workspaceName?: string
  /** Called with the answers when the last question is done. */
  onComplete?: (values: QuestionnaireValues) => void
  /** Called by the button on the last screen. */
  onOpen?: (values: QuestionnaireValues) => void
  labels?: Partial<Onboarding04Labels>
}

const defaultQuestions: QuizQuestion[] = [
  {
    name: 'role',
    title: 'What best describes you?',
    description: 'We set up your first views around it.',
    options: [
      {
        value: 'engineering',
        label: 'Engineer',
        description: 'I build and fix',
        icon: CodeIcon,
        adds: [
          { label: 'Issues', icon: BugIcon },
          { label: 'Sprints', icon: KanbanSquareIcon },
        ],
      },
      {
        value: 'design',
        label: 'Designer',
        description: 'I shape the product',
        icon: PaletteIcon,
        adds: [
          { label: 'Design reviews', icon: PaletteIcon },
          { label: 'Specs', icon: FileTextIcon },
        ],
      },
      {
        value: 'marketing',
        label: 'Marketer',
        description: 'I tell the story',
        icon: MegaphoneIcon,
        adds: [
          { label: 'Campaigns', icon: MegaphoneIcon },
          { label: 'Content calendar', icon: CalendarRangeIcon },
        ],
      },
      {
        value: 'founder',
        label: 'Founder',
        description: 'A bit of everything',
        icon: SparklesIcon,
        adds: [
          { label: 'Goals', icon: TargetIcon },
          { label: 'Metrics', icon: BarChart3Icon },
        ],
      },
    ],
  },
  {
    name: 'goals',
    title: 'What do you want to do here?',
    description: 'Pick as many as you like.',
    multiple: true,
    options: [
      {
        value: 'plan',
        label: 'Plan the roadmap',
        icon: CalendarRangeIcon,
        adds: [{ label: 'Roadmap', icon: CalendarRangeIcon }],
      },
      {
        value: 'docs',
        label: 'Write docs',
        icon: BookOpenIcon,
        adds: [{ label: 'Wiki', icon: BookOpenIcon }],
      },
      {
        value: 'track',
        label: 'Track numbers',
        icon: BarChart3Icon,
        adds: [{ label: 'Metrics', icon: BarChart3Icon }],
      },
      {
        value: 'talk',
        label: 'Talk with the team',
        icon: MessagesSquareIcon,
        adds: [{ label: 'Threads', icon: MessagesSquareIcon }],
      },
    ],
  },
  {
    name: 'size',
    title: 'How big is your team?',
    options: [
      { value: 'solo', label: 'Just me', icon: UserIcon },
      {
        value: 'small',
        label: '2 to 10',
        icon: UsersIcon,
        adds: [{ label: 'Team', icon: UsersIcon }],
      },
      {
        value: 'large',
        label: 'More than 10',
        icon: ShieldCheckIcon,
        adds: [
          { label: 'Team', icon: UsersIcon },
          { label: 'Permissions', icon: ShieldCheckIcon },
        ],
      },
    ],
  },
]

const defaultLabels: Onboarding04Labels = {
  preview: 'Your workspace',
  previewEmpty: 'Answer a question to see your workspace take shape.',
  doneTitle: 'Your workspace is ready',
  doneDescription: 'We set it up from your answers. You can change any of it later.',
  open: 'Open workspace',
  restart: 'Start over',
}

/** Every feature the answers add, once each, in question order. */
export function featuresFor(questions: QuizQuestion[], values: QuestionnaireValues) {
  const seen = new Map<string, WorkspaceFeature>()
  for (const q of questions) {
    const answer = values[q.name]
    const picked = Array.isArray(answer) ? answer : answer ? [answer] : []
    for (const option of q.options) {
      if (!picked.includes(option.value)) continue
      for (const f of option.adds ?? []) if (!seen.has(f.label)) seen.set(f.label, f)
    }
  }
  return [...seen.values()]
}

/**
 * A personalization quiz, one question at a time on big cards, beside a live preview of the
 * workspace it is building: every answer adds sidebar entries and home tiles as you pick.
 * The last screen shows the finished workspace and a way in.
 */
function Onboarding04({
  questions = defaultQuestions,
  workspaceName = 'Acme',
  onComplete,
  onOpen,
  labels: labelsProp,
  className,
  ...props
}: Onboarding04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [values, setValues] = React.useState<QuestionnaireValues>({})
  const [done, setDone] = React.useState(false)
  // A new key remounts the questionnaire, which is how it starts over.
  const [run, setRun] = React.useState(0)
  const heading = React.useRef<HTMLHeadingElement>(null)
  const features = featuresFor(questions, values)

  React.useEffect(() => {
    if (done) heading.current?.focus()
  }, [done])

  // The questionnaire keeps its answers to itself, so the preview reads them off the form.
  const read = (form: HTMLFormElement) => {
    const data = new FormData(form)
    setValues(
      Object.fromEntries(
        questions.map((q) => [q.name, q.multiple ? data.getAll(q.name) : data.get(q.name)]),
      ) as QuestionnaireValues,
    )
  }

  return (
    <section
      data-slot="block-onboarding-04"
      aria-labelledby={`${id}-preview`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-12 @md:px-6 @3xl:py-16 @4xl:grid-cols-[1fr_1.15fr] @4xl:items-start">
        <div className="rounded-3xl border bg-card p-5 shadow-sm @md:p-8">
          {done ? (
            <div className="flex flex-col items-start gap-4">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground duration-(--duration-slow,300ms) animate-in zoom-in-50 motion-reduce:animate-none">
                <SparklesIcon aria-hidden className="size-6" />
              </span>
              <h2 ref={heading} tabIndex={-1} className="text-heading outline-none">
                {labels.doneTitle}
              </h2>
              <p className="text-muted-foreground">{labels.doneDescription}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Button onClick={() => onOpen?.(values)}>{labels.open}</Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setValues({})
                    setDone(false)
                    setRun((r) => r + 1)
                  }}
                >
                  {labels.restart}
                </Button>
              </div>
            </div>
          ) : (
            <Questionnaire
              key={run}
              onChange={(e) => read(e.currentTarget)}
              onSubmit={(answers) => {
                setValues(answers)
                setDone(true)
                onComplete?.(answers)
              }}
            >
              <QuestionnaireProgress />
              {questions.map((q) => (
                <QuestionnaireItem key={q.name} name={q.name} multiple={q.multiple} required>
                  <QuestionnaireTitle className="text-heading">{q.title}</QuestionnaireTitle>
                  {q.description && (
                    <QuestionnaireDescription>{q.description}</QuestionnaireDescription>
                  )}
                  <QuestionnaireChoices className="grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-3">
                    {q.options.map((o) => (
                      <QuestionnaireChoice
                        key={o.value}
                        value={o.value}
                        className="relative min-h-28 flex-col items-start justify-between gap-3 rounded-2xl p-4 [&>span:first-of-type]:absolute [&>span:first-of-type]:end-3 [&>span:first-of-type]:top-3"
                      >
                        <span className="flex flex-col gap-3">
                          {o.icon && (
                            <o.icon
                              aria-hidden
                              className="size-6 text-muted-foreground transition-colors group-has-[:checked]/choice:text-primary motion-reduce:transition-none"
                            />
                          )}
                          <span className="flex flex-col gap-0.5">
                            <span className="font-medium">{o.label}</span>
                            {o.description && (
                              <span className="text-muted-foreground">{o.description}</span>
                            )}
                          </span>
                        </span>
                      </QuestionnaireChoice>
                    ))}
                  </QuestionnaireChoices>
                  <QuestionnaireError />
                </QuestionnaireItem>
              ))}
              <QuestionnaireActions className="justify-between border-t pt-5">
                <QuestionnairePrevious variant="ghost" />
                <span className="ms-auto flex gap-2">
                  <QuestionnaireNext />
                  <QuestionnaireSubmit />
                </span>
              </QuestionnaireActions>
            </Questionnaire>
          )}
        </div>

        <div
          className={cn(
            'overflow-hidden rounded-3xl border bg-background shadow-sm transition-shadow duration-500 @4xl:sticky @4xl:top-6',
            done && 'shadow-primary/20 shadow-xl ring-2 ring-primary/40',
          )}
        >
          <div className="flex items-center gap-2 border-b bg-muted/40 px-4 py-2.5">
            <span aria-hidden className="flex gap-1.5">
              <span className="size-2.5 rounded-full bg-muted-foreground/25" />
              <span className="size-2.5 rounded-full bg-muted-foreground/25" />
              <span className="size-2.5 rounded-full bg-muted-foreground/25" />
            </span>
            <h2 id={`${id}-preview`} className="ms-2 font-medium text-muted-foreground text-xs">
              {labels.preview}
            </h2>
          </div>
          <div className="flex min-h-80">
            <nav
              aria-label={workspaceName}
              className="flex w-36 shrink-0 flex-col gap-0.5 border-e bg-muted/20 p-2 text-sm @md:w-44"
            >
              <span className="mb-2 flex items-center gap-2 px-2 py-1 font-semibold">
                <span
                  aria-hidden
                  className="flex size-6 items-center justify-center rounded-md bg-primary font-bold text-primary-foreground text-xs"
                >
                  {workspaceName.charAt(0)}
                </span>
                <span className="truncate">{workspaceName}</span>
              </span>
              <ul className="flex flex-col gap-0.5">
                {[
                  { label: 'Home', icon: HomeIcon },
                  { label: 'Inbox', icon: InboxIcon },
                  ...features,
                ].map((f, i) => (
                  <li
                    key={f.label}
                    className={cn(
                      'flex items-center gap-2 rounded-md px-2 py-1.5 text-muted-foreground',
                      i === 0 && 'bg-accent text-accent-foreground',
                      i > 1 &&
                        'fade-in-0 slide-in-from-left-2 animate-in duration-(--duration-slow,300ms) motion-reduce:animate-none',
                    )}
                  >
                    {f.icon && <f.icon aria-hidden className="size-4 shrink-0" />}
                    <span className="truncate">{f.label}</span>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
              <div className="h-3 w-1/3 rounded bg-muted" aria-hidden />
              {features.length === 0 ? (
                <p className="m-auto max-w-56 text-center text-muted-foreground text-sm">
                  {labels.previewEmpty}
                </p>
              ) : (
                <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-3">
                  {features.map((f) => (
                    <li
                      key={f.label}
                      className="fade-in-0 zoom-in-95 flex min-h-24 animate-in flex-col justify-between gap-3 rounded-xl border bg-card p-3 shadow-xs duration-(--duration-slow,300ms) motion-reduce:animate-none"
                    >
                      <span className="flex items-center gap-2 font-medium text-sm">
                        {f.icon && <f.icon aria-hidden className="size-4 text-primary" />}
                        {f.label}
                      </span>
                      <span aria-hidden className="flex flex-col gap-1.5">
                        <span className="h-1.5 w-full rounded bg-muted" />
                        <span className="h-1.5 w-3/5 rounded bg-muted" />
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export { Onboarding04 }
