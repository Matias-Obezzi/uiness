'use client'

import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  FlagIcon,
  RotateCcwIcon,
  TimerIcon,
  XIcon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Progress } from '@/components/ui/progress'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { Sortable, SortableHandle, SortableItem } from '@/components/ui/sortable'
import { cn } from '@/lib/utils'

export interface QuizOption {
  id: string
  label: string
}

export interface QuizQuestion {
  id: string
  /**
   * `single` picks one option, `multiple` all that apply, `text` types the answer and `order`
   * puts the options in order.
   */
  kind: 'single' | 'multiple' | 'text' | 'order'
  prompt: string
  /** The choices, or the items to order in the order they start in. */
  options?: QuizOption[]
  /**
   * The right option id for `single`; the right ids for `multiple`, in any order; the accepted
   * answers for `text`; the ids in the right order for `order`.
   */
  answer: string | string[]
  explanation?: string
  /** What it tests, for the breakdown of the score. */
  topic?: string
}

/** Answers by question id: an option id or the typed text, or a list of ids. */
export type QuizAnswers = Record<string, string | string[]>

export interface QuizResult {
  correct: number
  total: number
  /** Out of 100, rounded. */
  score: number
  passed: boolean
  answers: QuizAnswers
}

export interface Learning02Labels {
  question: (n: number, total: number) => string
  view: string
  oneAtATime: string
  allQuestions: string
  questions: string
  status: (n: number, answered: boolean, flagged: boolean) => string
  timeLeft: (time: string) => string
  flag: string
  previous: string
  next: string
  review: string
  reviewTitle: string
  reviewHint: (unanswered: number, flagged: number) => string
  backToQuiz: string
  submit: string
  chooseOne: string
  chooseAll: string
  typeAnswer: string
  dragToOrder: string
  results: string
  passed: string
  failed: string
  scoreLine: (correct: number, total: number) => string
  byTopic: string
  correct: string
  incorrect: string
  yourAnswer: string
  rightAnswer: string
  noAnswer: string
  retake: string
}

export interface Learning02Props
  extends Omit<React.ComponentProps<'section'>, 'title' | 'onSubmit'> {
  title?: string
  questions?: QuizQuestion[]
  /** Seconds to answer; it hands in by itself when time is up. 0 for no timer. Default 300. */
  timeLimit?: number
  /** The score out of 100 that passes. Default 70. */
  passMark?: number
  /** Called once the quiz is handed in, by the button or when time is up. */
  onSubmit?: (result: QuizResult) => void
  labels?: Partial<Learning02Labels>
}

const defaultLabels: Learning02Labels = {
  question: (n, total) => `Question ${n} of ${total}`,
  view: 'Show',
  oneAtATime: 'One at a time',
  allQuestions: 'All questions',
  questions: 'Questions',
  status: (n, answered, flagged) =>
    `Question ${n}, ${answered ? 'answered' : 'not answered'}${flagged ? ', flagged' : ''}`,
  timeLeft: (time) => `${time} left`,
  flag: 'Flag for review',
  previous: 'Previous',
  next: 'Next',
  review: 'Review answers',
  reviewTitle: 'Before you hand in',
  reviewHint: (unanswered, flagged) =>
    `${unanswered} not answered, ${flagged} flagged. Pick one to go back to it.`,
  backToQuiz: 'Back to the quiz',
  submit: 'Hand in',
  chooseOne: 'Choose one.',
  chooseAll: 'Choose all that apply.',
  typeAnswer: 'Your answer',
  dragToOrder: 'Drag, or press Space and use the arrows, to put them in order.',
  results: 'Your results',
  passed: 'Passed',
  failed: 'Not passed yet',
  scoreLine: (correct, total) => `${correct} of ${total} right`,
  byTopic: 'By topic',
  correct: 'Right',
  incorrect: 'Wrong',
  yourAnswer: 'Your answer',
  rightAnswer: 'Right answer',
  noAnswer: 'No answer',
  retake: 'Take it again',
}

const defaultQuestions: QuizQuestion[] = [
  {
    id: 'q1',
    kind: 'single',
    topic: 'Layout',
    prompt: 'On an eight point grid, which gap fits?',
    options: [
      { id: 'a', label: '10px' },
      { id: 'b', label: '24px' },
      { id: 'c', label: '30px' },
    ],
    answer: 'b',
    explanation: '24 is three steps of eight; 10 and 30 fall between steps.',
  },
  {
    id: 'q2',
    kind: 'multiple',
    topic: 'Color',
    prompt: 'Which pairs pass WCAG AA for body text?',
    options: [
      { id: 'a', label: 'Black on white' },
      { id: 'b', label: 'Light gray on white' },
      { id: 'c', label: 'White on dark blue' },
      { id: 'd', label: 'Yellow on white' },
    ],
    answer: ['a', 'c'],
    explanation:
      'Body text needs a contrast of 4.5 to 1; light gray and yellow on white fall short.',
  },
  {
    id: 'q3',
    kind: 'text',
    topic: 'Type',
    prompt: 'What is the space between lines of text called?',
    answer: ['leading', 'line height', 'line-height'],
    explanation: 'Leading, from the strips of lead set between lines of metal type.',
  },
  {
    id: 'q4',
    kind: 'order',
    topic: 'Layout',
    prompt: 'Put the design steps in the order the course teaches.',
    options: [
      { id: 'color', label: 'Color' },
      { id: 'layout', label: 'Layout' },
      { id: 'type', label: 'Type' },
    ],
    answer: ['layout', 'type', 'color'],
    explanation: 'Where things go first, then how they read, then how they feel.',
  },
  {
    id: 'q5',
    kind: 'single',
    topic: 'Color',
    prompt: 'What should never carry meaning on its own?',
    options: [
      { id: 'a', label: 'An icon with a label' },
      { id: 'b', label: 'Color' },
      { id: 'c', label: 'A heading' },
    ],
    answer: 'b',
    explanation: 'One reader in twelve men sees color differently: pair it with text or a shape.',
  },
]

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

const normal = (text: string) => text.trim().toLowerCase().replace(/\s+/g, ' ')
const sameList = (a: string[], b: string[]) =>
  a.length === b.length && a.every((x, i) => x === b[i])

/** Whether an answer is right. Order counts for `order` only; typed text ignores case and spaces. */
export function gradeQuestion(question: QuizQuestion, value: string | string[] | undefined) {
  const answer = [question.answer].flat()
  if (value === undefined) return false
  if (question.kind === 'single') return value === question.answer
  if (question.kind === 'text') return answer.some((a) => normal(a) === normal(String(value)))
  const given = [value].flat()
  if (question.kind === 'order') return sameList(given, answer)
  return sameList([...given].sort(), [...answer].sort())
}

/** An `order` question always has an order, the one it starts in if untouched. */
const answerOf = (question: QuizQuestion, answers: QuizAnswers) =>
  answers[question.id] ??
  (question.kind === 'order' ? (question.options ?? []).map((o) => o.id) : undefined)

const isAnswered = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value.length > 0 : !!value?.trim()

function result(questions: QuizQuestion[], answers: QuizAnswers, passMark: number): QuizResult {
  const correct = questions.filter((q) => gradeQuestion(q, answerOf(q, answers))).length
  const score = questions.length ? Math.round((correct / questions.length) * 100) : 0
  return { correct, total: questions.length, score, passed: score >= passMark, answers }
}

/** An answer as words: option labels, joined with arrows for an order. */
function describe(question: QuizQuestion, value: string | string[] | undefined) {
  if (value === undefined || !isAnswered(value)) return undefined
  if (question.kind === 'text') return String(value)
  const label = (id: string) => question.options?.find((o) => o.id === id)?.label ?? id
  return [value]
    .flat()
    .map(label)
    .join(question.kind === 'order' ? ' → ' : ', ')
}

const option =
  'flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm transition-colors hover:bg-accent has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5 pointer-coarse:min-h-11'

function QuestionField({
  question,
  value,
  number,
  total,
  onChange,
  labels,
  headingRef,
}: {
  question: QuizQuestion
  value: string | string[] | undefined
  number: number
  total: number
  onChange: (value: string | string[]) => void
  labels: Learning02Labels
  headingRef?: React.Ref<HTMLLegendElement>
}) {
  const id = React.useId()
  const options = question.options ?? []
  const hint = {
    single: labels.chooseOne,
    multiple: labels.chooseAll,
    text: undefined,
    order: labels.dragToOrder,
  }[question.kind]
  return (
    <fieldset aria-describedby={hint ? `${id}-hint` : undefined} className="flex flex-col gap-3">
      <legend ref={headingRef} tabIndex={-1} className="mb-1 outline-none">
        <span className="block text-muted-foreground text-xs">
          {labels.question(number, total)}
        </span>
        <span className="font-semibold text-lg">{question.prompt}</span>
      </legend>
      {hint && (
        <p id={`${id}-hint`} className="text-muted-foreground text-sm">
          {hint}
        </p>
      )}
      {question.kind === 'single' && (
        <RadioGroup
          value={typeof value === 'string' ? value : ''}
          onValueChange={onChange}
          className="gap-2"
        >
          {options.map((o) => (
            <label key={o.id} htmlFor={`${id}-${o.id}`} className={option}>
              <RadioGroupItem id={`${id}-${o.id}`} value={o.id} />
              {o.label}
            </label>
          ))}
        </RadioGroup>
      )}
      {question.kind === 'multiple' && (
        <div className="grid gap-2">
          {options.map((o) => {
            const picked = Array.isArray(value) ? value : []
            return (
              <label key={o.id} htmlFor={`${id}-${o.id}`} className={option}>
                <Checkbox
                  id={`${id}-${o.id}`}
                  checked={picked.includes(o.id)}
                  onCheckedChange={(on) =>
                    onChange(on ? [...picked, o.id] : picked.filter((p) => p !== o.id))
                  }
                />
                {o.label}
              </label>
            )
          })}
        </div>
      )}
      {question.kind === 'text' && (
        <Input
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value)}
          aria-label={labels.typeAnswer}
          placeholder={labels.typeAnswer}
          autoComplete="off"
          className="max-w-sm"
        />
      )}
      {question.kind === 'order' && (
        <Sortable
          items={Array.isArray(value) ? value : options.map((o) => o.id)}
          onReorder={onChange}
          withHandle
          className="gap-2"
        >
          {(item, i) => (
            <SortableItem
              key={item}
              id={item}
              aria-label={options.find((o) => o.id === item)?.label}
              className="gap-3"
            >
              <SortableHandle className="relative pointer-coarse:after:absolute pointer-coarse:after:-inset-2.5" />
              <span className="font-mono text-muted-foreground text-xs tabular-nums">{i + 1}</span>
              {options.find((o) => o.id === item)?.label}
            </SortableItem>
          )}
        </Sortable>
      )}
    </fieldset>
  )
}

/**
 * A quiz or an exam: one question at a time or all on one page, with single and multiple
 * choice, typed answers and putting things in order. A timer counts down and hands in when time
 * is up. Flag questions to come back to, review what is left before handing in, then read the
 * score, a breakdown by topic and why each answer is right.
 */
function Learning02({
  title = 'Module 1 quiz: foundations',
  questions = defaultQuestions,
  timeLimit = 300,
  passMark = 70,
  onSubmit,
  labels: labelsProp,
  className,
  ...props
}: Learning02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [answers, setAnswers] = React.useState<QuizAnswers>({})
  const [flagged, setFlagged] = React.useState<Set<string>>(() => new Set())
  const [index, setIndex] = React.useState(0)
  const [view, setView] = React.useState<'one' | 'all'>('one')
  const [reviewing, setReviewing] = React.useState(false)
  const [submitted, setSubmitted] = React.useState(false)
  const [remaining, setRemaining] = React.useState(timeLimit)
  const finished = submitted || (timeLimit > 0 && remaining === 0)
  const heading = React.useRef<HTMLElement>(null)
  const moved = React.useRef(false)
  const timeUp = React.useRef(() => {})

  const report = () => onSubmit?.(result(questions, answers, passMark))
  React.useEffect(() => {
    timeUp.current = report
  })

  React.useEffect(() => {
    if (finished || timeLimit <= 0) return
    const timer = setTimeout(() => {
      setRemaining(remaining - 1)
      if (remaining === 1) timeUp.current()
    }, 1000)
    return () => clearTimeout(timer)
  }, [remaining, finished, timeLimit])

  // After a step, the new question's title (or the results heading) takes the focus.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the step changes
  React.useEffect(() => {
    if (!moved.current) return
    moved.current = false
    heading.current?.focus()
  }, [index, reviewing, finished, view])

  const go = (next: number) => {
    moved.current = true
    setReviewing(false)
    if (view === 'all') {
      const el = document.getElementById(`${id}-q-${next}`)
      el?.scrollIntoView({ block: 'start' })
      el?.querySelector('legend')?.focus()
      moved.current = false
    }
    setIndex(next)
  }

  const toggleFlag = (questionId: string) => {
    const next = new Set(flagged)
    if (!next.delete(questionId)) next.add(questionId)
    setFlagged(next)
  }

  const submit = () => {
    moved.current = true
    setSubmitted(true)
    report()
  }

  const retake = () => {
    moved.current = true
    setAnswers({})
    setFlagged(new Set())
    setIndex(0)
    setReviewing(false)
    setSubmitted(false)
    setRemaining(timeLimit)
  }

  const answered = (q: QuizQuestion) => isAnswered(answerOf(q, answers))
  const unanswered = questions.filter((q) => !answered(q)).length
  const question = questions[index]
  const field = (q: QuizQuestion, i: number) => (
    <QuestionField
      question={q}
      value={answerOf(q, answers)}
      number={i + 1}
      total={questions.length}
      onChange={(value) => setAnswers((a) => ({ ...a, [q.id]: value }))}
      labels={labels}
      headingRef={view === 'one' ? (heading as React.Ref<HTMLLegendElement>) : undefined}
    />
  )
  const flagButton = (q: QuizQuestion) => (
    <Button
      variant="ghost"
      size="sm"
      aria-pressed={flagged.has(q.id)}
      onClick={() => toggleFlag(q.id)}
      className="aria-pressed:text-chart-4"
    >
      <FlagIcon aria-hidden="true" className={cn(flagged.has(q.id) && 'fill-current')} />
      {labels.flag}
    </Button>
  )

  if (finished) {
    const r = result(questions, answers, passMark)
    const topics = [...new Set(questions.map((q) => q.topic).filter(Boolean))] as string[]
    return (
      <section
        data-slot="block-learning-02"
        aria-labelledby={`${id}-title`}
        className={cn('@container w-full', className)}
        {...props}
      >
        <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8 @md:px-6">
          <div className="flex flex-col items-center gap-4 rounded-2xl border bg-card p-6 text-center @md:flex-row @md:text-left">
            <div
              className="grid size-28 shrink-0 place-items-center rounded-full"
              style={{
                background: `conic-gradient(${r.passed ? 'var(--chart-2)' : 'var(--destructive)'} ${r.score}%, var(--muted) 0)`,
              }}
            >
              <span className="grid size-22 place-items-center rounded-full bg-card font-bold text-3xl tabular-nums">
                {r.score}%
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-muted-foreground text-sm">{title}</p>
              <h2
                id={`${id}-title`}
                ref={heading as React.Ref<HTMLHeadingElement>}
                tabIndex={-1}
                className="font-semibold text-2xl outline-none"
              >
                {labels.results}: {r.passed ? labels.passed : labels.failed}
              </h2>
              <p className="text-muted-foreground">{labels.scoreLine(r.correct, r.total)}</p>
            </div>
            <Button variant="outline" onClick={retake} className="@md:ml-auto">
              <RotateCcwIcon aria-hidden="true" />
              {labels.retake}
            </Button>
          </div>

          {topics.length > 0 && (
            <div className="flex flex-col gap-3">
              <h3 className="font-semibold">{labels.byTopic}</h3>
              <dl className="grid gap-3 @md:grid-cols-3">
                {topics.map((topic) => {
                  const of = questions.filter((q) => q.topic === topic)
                  const right = of.filter((q) => gradeQuestion(q, answerOf(q, answers))).length
                  return (
                    <div key={topic} className="flex flex-col gap-2 rounded-lg border p-3">
                      <dt className="flex justify-between text-sm">
                        {topic}
                        <span className="text-muted-foreground tabular-nums">
                          {right}/{of.length}
                        </span>
                      </dt>
                      <dd>
                        <Progress
                          value={(right / of.length) * 100}
                          aria-label={`${topic}: ${labels.scoreLine(right, of.length)}`}
                          className="h-1.5"
                        />
                      </dd>
                    </div>
                  )
                })}
              </dl>
            </div>
          )}

          <ol className="flex flex-col gap-3">
            {questions.map((q, i) => {
              const value = answerOf(q, answers)
              const right = gradeQuestion(q, value)
              return (
                <li key={q.id} className="flex gap-3 rounded-lg border p-4 text-sm">
                  <span
                    className={cn(
                      'grid size-6 shrink-0 place-items-center rounded-full text-white [&_svg]:size-3.5',
                      right ? 'bg-chart-2' : 'bg-destructive',
                    )}
                  >
                    {right ? <CheckIcon aria-hidden="true" /> : <XIcon aria-hidden="true" />}
                    <span className="sr-only">{right ? labels.correct : labels.incorrect}</span>
                  </span>
                  <div className="flex min-w-0 flex-col gap-1">
                    <p className="font-medium">
                      {i + 1}. {q.prompt}
                    </p>
                    <p>
                      <span className="text-muted-foreground">{labels.yourAnswer}: </span>
                      {describe(q, value) ?? labels.noAnswer}
                    </p>
                    {!right && (
                      <p>
                        <span className="text-muted-foreground">{labels.rightAnswer}: </span>
                        {q.kind === 'text' ? [q.answer].flat()[0] : describe(q, q.answer)}
                      </p>
                    )}
                    {q.explanation && <p className="text-muted-foreground">{q.explanation}</p>}
                  </div>
                </li>
              )
            })}
          </ol>
        </div>
      </section>
    )
  }

  return (
    <section
      data-slot="block-learning-02"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-8 @md:px-6 @3xl:grid-cols-[minmax(0,1fr)_14rem]">
        <header className="flex flex-wrap items-center gap-3 @3xl:col-span-2">
          <h2 id={`${id}-title`} className="mr-auto font-semibold text-xl tracking-tight">
            {title}
          </h2>
          <SegmentedControl
            aria-label={labels.view}
            value={view}
            onValueChange={(v) => {
              moved.current = false
              setView(v as 'one' | 'all')
            }}
            size="sm"
          >
            <SegmentedControlItem value="one">{labels.oneAtATime}</SegmentedControlItem>
            <SegmentedControlItem value="all">{labels.allQuestions}</SegmentedControlItem>
          </SegmentedControl>
          {timeLimit > 0 && (
            <p
              role="timer"
              aria-label={labels.timeLeft(clock(remaining))}
              className={cn(
                'flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-sm tabular-nums',
                remaining <= 60 && 'border-destructive text-destructive',
              )}
            >
              <TimerIcon aria-hidden="true" className="size-4" />
              {clock(remaining)}
            </p>
          )}
        </header>

        <div className="flex min-w-0 flex-col gap-6">
          {reviewing ? (
            <div className="flex flex-col gap-4 rounded-xl border bg-card p-5">
              <h3
                ref={heading as React.Ref<HTMLHeadingElement>}
                tabIndex={-1}
                className="font-semibold text-lg outline-none"
              >
                {labels.reviewTitle}
              </h3>
              <p className="text-muted-foreground text-sm">
                {labels.reviewHint(unanswered, flagged.size)}
              </p>
              <ul className="flex flex-col gap-1">
                {questions.map((q, i) => (
                  <li key={q.id}>
                    <button
                      type="button"
                      onClick={() => go(i)}
                      className="flex w-full items-center gap-3 rounded-md px-2 py-2 text-left text-sm outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:min-h-11"
                    >
                      <span className="w-6 font-mono text-muted-foreground tabular-nums">
                        {i + 1}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{q.prompt}</span>
                      {flagged.has(q.id) && (
                        <>
                          <FlagIcon
                            aria-hidden="true"
                            className="size-4 fill-current text-chart-4"
                          />
                          <span className="sr-only">{labels.flag}</span>
                        </>
                      )}
                      <span
                        className={cn(
                          'text-xs',
                          answered(q) ? 'text-muted-foreground' : 'font-medium text-destructive',
                        )}
                      >
                        {describe(q, answerOf(q, answers)) ?? labels.noAnswer}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap justify-between gap-2">
                <Button variant="outline" onClick={() => go(index)}>
                  {labels.backToQuiz}
                </Button>
                <Button onClick={submit}>{labels.submit}</Button>
              </div>
            </div>
          ) : view === 'one' && question ? (
            <div className="flex flex-col gap-6 rounded-xl border bg-card p-5">
              <Progress
                value={((index + 1) / questions.length) * 100}
                aria-label={labels.question(index + 1, questions.length)}
                className="h-1"
              />
              <div key={question.id}>{field(question, index)}</div>
              <div className="flex flex-wrap items-center gap-2">
                {flagButton(question)}
                <Button
                  variant="outline"
                  className="ml-auto"
                  disabled={index === 0}
                  onClick={() => go(index - 1)}
                >
                  <ChevronLeftIcon aria-hidden="true" />
                  {labels.previous}
                </Button>
                {index < questions.length - 1 ? (
                  <Button onClick={() => go(index + 1)}>
                    {labels.next}
                    <ChevronRightIcon aria-hidden="true" />
                  </Button>
                ) : (
                  <Button
                    onClick={() => {
                      moved.current = true
                      setReviewing(true)
                    }}
                  >
                    {labels.review}
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <>
              {questions.map((q, i) => (
                <div
                  key={q.id}
                  id={`${id}-q-${i}`}
                  className="flex scroll-mt-4 flex-col gap-4 rounded-xl border bg-card p-5"
                >
                  {field(q, i)}
                  <div>{flagButton(q)}</div>
                </div>
              ))}
              <Button
                className="self-end"
                onClick={() => {
                  moved.current = true
                  setReviewing(true)
                }}
              >
                {labels.review}
              </Button>
            </>
          )}
        </div>

        <nav aria-label={labels.questions} className="h-fit @3xl:sticky @3xl:top-4">
          <h3 className="mb-2 font-medium text-muted-foreground text-sm">{labels.questions}</h3>
          <ol className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-2">
            {questions.map((q, i) => (
              <li key={q.id}>
                <button
                  type="button"
                  aria-label={labels.status(i + 1, answered(q), flagged.has(q.id))}
                  aria-current={!reviewing && view === 'one' && i === index ? 'step' : undefined}
                  onClick={() => go(i)}
                  className={cn(
                    'relative grid size-11 place-items-center rounded-lg border font-mono text-sm tabular-nums outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-[current=step]:ring-2 aria-[current=step]:ring-primary',
                    answered(q) && 'border-primary bg-primary/10',
                  )}
                >
                  {i + 1}
                  {flagged.has(q.id) && (
                    <FlagIcon
                      aria-hidden="true"
                      className="absolute -top-1.5 -right-1.5 size-3.5 fill-current text-chart-4"
                    />
                  )}
                </button>
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </section>
  )
}

export { Learning02 }
