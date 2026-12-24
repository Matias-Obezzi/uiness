'use client'

import {
  ArrowDownIcon,
  ArrowUpIcon,
  CheckSquareIcon,
  HourglassIcon,
  type LucideIcon,
  MailIcon,
  PhoneIcon,
  PlusIcon,
  SplitIcon,
  Trash2Icon,
} from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ChipGroup, ChipGroupItem } from '@/components/ui/chip-group'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { NumberField } from '@/components/ui/number-field'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'

export type SequenceStepType = 'email' | 'wait' | 'call' | 'task'

export interface SequenceVariant {
  id: string
  subject: string
  sent: number
  opened: number
  replied: number
}

export interface SequenceStep {
  id: string
  type: SequenceStepType
  /** What to do, for a call or a task. */
  title?: string
  /** Days to wait, for a wait step. */
  days?: number
  /** One version of the email, or two for an A/B test. */
  variants?: SequenceVariant[]
}

export type EnrollmentStatus = 'active' | 'replied' | 'bounced' | 'finished'

export interface SequenceEnrollment {
  id: string
  name: string
  company: string
  /** Id of the step the person is on. */
  step: string
  status: EnrollmentStatus
}

export interface Crm05Labels {
  active: string
  paused: string
  steps: string
  types: Record<SequenceStepType, string>
  /** `{n}` and `{day}` are replaced. */
  stepHeading: string
  /** After the number of days to wait. */
  days: string
  waitFor: string
  opens: string
  replies: string
  winner: string
  addVariant: string
  /** `{count}` is replaced. */
  here: string
  /** `{n}` is replaced. */
  moveUp: string
  /** `{n}` is replaced. */
  moveDown: string
  /** `{n}` is replaced. */
  remove: string
  addStep: string
  newEmail: string
  newCall: string
  newTask: string
  enrolled: string
  statuses: Record<EnrollmentStatus, string>
  filter: string
  nobody: string
  openRate: string
  replyRate: string
}

export interface Crm05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  description?: React.ReactNode | null
  steps?: SequenceStep[]
  enrollments?: SequenceEnrollment[]
  defaultActive?: boolean
  onStepsChange?: (steps: SequenceStep[]) => void
  onActiveChange?: (active: boolean) => void
  locale?: string
  labels?: Partial<Crm05Labels>
}

const defaultLabels: Crm05Labels = {
  active: 'Active',
  paused: 'Paused',
  steps: 'Steps',
  types: { email: 'Email', wait: 'Wait', call: 'Call', task: 'Task' },
  stepHeading: 'Step {n} · Day {day}',
  days: 'days',
  waitFor: 'Days to wait',
  opens: 'Opened',
  replies: 'Replied',
  winner: 'Leading',
  addVariant: 'Add A/B test',
  here: '{count} here now',
  moveUp: 'Move step {n} up',
  moveDown: 'Move step {n} down',
  remove: 'Remove step {n}',
  addStep: 'Add step',
  newEmail: 'Following up',
  newCall: 'Call to follow up',
  newTask: 'Follow up by hand',
  enrolled: 'Enrolled',
  statuses: { active: 'Active', replied: 'Replied', bounced: 'Bounced', finished: 'Finished' },
  filter: 'Show people',
  nobody: 'Nobody here.',
  openRate: 'Open rate',
  replyRate: 'Reply rate',
}

const defaultSteps: SequenceStep[] = [
  {
    id: 's1',
    type: 'email',
    variants: [
      { id: 'a', subject: 'Quick question about {company}', sent: 412, opened: 247, replied: 38 },
      { id: 'b', subject: 'An idea for your support team', sent: 405, opened: 283, replied: 52 },
    ],
  },
  { id: 's2', type: 'wait', days: 3 },
  { id: 's3', type: 'call', title: 'Call and mention the case study' },
  { id: 's4', type: 'wait', days: 2 },
  {
    id: 's5',
    type: 'email',
    variants: [
      { id: 'a', subject: 'The case study I mentioned', sent: 296, opened: 171, replied: 21 },
    ],
  },
  { id: 's6', type: 'task', title: 'Connect on LinkedIn' },
]

const defaultEnrollments: SequenceEnrollment[] = [
  { id: 'e1', name: 'Maya Chen', company: 'Northwind', step: 's3', status: 'active' },
  { id: 'e2', name: 'Daniel Okoro', company: 'Lumen Labs', step: 's1', status: 'replied' },
  { id: 'e3', name: 'Sofia Rossi', company: 'Harbor & Co', step: 's5', status: 'active' },
  { id: 'e4', name: 'Kenji Watanabe', company: 'Atlas Freight', step: 's1', status: 'bounced' },
  { id: 'e5', name: 'Lena Fischer', company: 'Pinecone', step: 's3', status: 'active' },
  { id: 'e6', name: 'Omar Haddad', company: 'Kestrel Bank', step: 's6', status: 'finished' },
  { id: 'e7', name: 'Grace Miller', company: 'Mosaic', step: 's1', status: 'active' },
]

const icons: Record<SequenceStepType, LucideIcon> = {
  email: MailIcon,
  wait: HourglassIcon,
  call: PhoneIcon,
  task: CheckSquareIcon,
}

const statuses: EnrollmentStatus[] = ['active', 'replied', 'bounced', 'finished']

const statusVariant: Record<EnrollmentStatus, 'default' | 'secondary' | 'outline' | 'destructive'> =
  {
    active: 'secondary',
    replied: 'default',
    bounced: 'destructive',
    finished: 'outline',
  }

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

const rate = (part: number, whole: number) => (whole > 0 ? part / whole : 0)

/**
 * An outreach sequence builder. Emails, waits, calls and tasks run down a vertical flow with the
 * day each one lands on; emails show their open and reply rates, and an A/B test shows both
 * versions with the one ahead on replies marked. Steps move up and down, go away, or get added
 * from a menu, and the days follow. Beside the flow, the people enrolled, filtered by status, with
 * the step each is on. The list moves under the flow on a narrow container.
 */
function Crm05({
  title = 'Outbound · Support leaders',
  description = 'Six touches over two weeks.',
  steps: stepsProp = defaultSteps,
  enrollments = defaultEnrollments,
  defaultActive = true,
  onStepsChange,
  onActiveChange,
  locale = 'en-US',
  labels: labelsProp,
  className,
  ...props
}: Crm05Props) {
  const labels = {
    ...defaultLabels,
    ...labelsProp,
    types: { ...defaultLabels.types, ...labelsProp?.types },
    statuses: { ...defaultLabels.statuses, ...labelsProp?.statuses },
  }
  const id = React.useId()
  const [steps, setSteps] = React.useState(stepsProp)
  const [active, setActive] = React.useState(defaultActive)
  const [status, setStatus] = React.useState<EnrollmentStatus | ''>('')
  const nextId = React.useRef(0)

  const formatPercent = new Intl.NumberFormat(locale, { style: 'percent' })
  const change = (next: SequenceStep[]) => {
    setSteps(next)
    onStepsChange?.(next)
  }
  const move = (index: number, by: number) => {
    const next = [...steps]
    const [step] = next.splice(index, 1)
    if (step) next.splice(index + by, 0, step)
    change(next)
  }
  const add = (type: SequenceStepType) => {
    nextId.current += 1
    const stepId = `${id}-step-${nextId.current}`
    const step: SequenceStep =
      type === 'email'
        ? {
            id: stepId,
            type,
            variants: [{ id: 'a', subject: labels.newEmail, sent: 0, opened: 0, replied: 0 }],
          }
        : type === 'wait'
          ? { id: stepId, type, days: 2 }
          : { id: stepId, type, title: type === 'call' ? labels.newCall : labels.newTask }
    change([...steps, step])
  }

  // Each step lands after every wait before it; the first touch is day 1.
  const daysAt = steps.map(
    (_, i) =>
      1 + steps.slice(0, i).reduce((sum, s) => sum + (s.type === 'wait' ? (s.days ?? 0) : 0), 0),
  )
  const variants = steps.flatMap((s) => s.variants ?? [])
  const sent = variants.reduce((sum, v) => sum + v.sent, 0)
  const opened = variants.reduce((sum, v) => sum + v.opened, 0)
  const replied = variants.reduce((sum, v) => sum + v.replied, 0)
  const people = status ? enrollments.filter((e) => e.status === status) : enrollments

  return (
    <section
      data-slot="block-crm-05"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 @xl:px-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id={`${id}-title`} className="text-heading">
              {title}
            </h2>
            {description && <p className="mt-1 text-muted-foreground text-sm">{description}</p>}
          </div>
          <div className="flex items-center gap-2">
            <Switch
              id={`${id}-active`}
              checked={active}
              onCheckedChange={(on) => {
                setActive(on)
                onActiveChange?.(on)
              }}
            />
            <label htmlFor={`${id}-active`} className="font-medium text-sm">
              {active ? labels.active : labels.paused}
            </label>
          </div>
        </header>

        <dl className="grid grid-cols-3 gap-4">
          {[
            [labels.enrolled, String(enrollments.length)],
            [labels.openRate, formatPercent.format(rate(opened, sent))],
            [labels.replyRate, formatPercent.format(rate(replied, sent))],
          ].map(([term, value]) => (
            <div key={term} className="rounded-xl border bg-card p-4">
              <dt className="truncate text-muted-foreground text-sm">{term}</dt>
              <dd className="mt-1 font-semibold text-xl tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="grid gap-6 @4xl:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0">
            <h3 id={`${id}-steps`} className="sr-only">
              {labels.steps}
            </h3>
            <ol aria-labelledby={`${id}-steps`} className="grid">
              {steps.map((step, i) => {
                const Icon = icons[step.type]
                const n = String(i + 1)
                const here = enrollments.filter((e) => e.step === step.id).length
                const tested = (step.variants?.length ?? 0) > 1
                const best = tested
                  ? step.variants?.reduce((a, b) =>
                      rate(b.replied, b.sent) > rate(a.replied, a.sent) ? b : a,
                    )
                  : undefined
                return (
                  <li
                    key={step.id}
                    className="relative grid grid-cols-[2.5rem_minmax(0,1fr)] gap-3 pb-4 last:pb-0"
                  >
                    {/* The line from this step to the next. */}
                    <span
                      aria-hidden
                      className="absolute top-11 bottom-1 left-5 w-px bg-border [li:last-child>&]:hidden"
                    />
                    <span
                      className={cn(
                        'grid size-10 place-items-center rounded-full border bg-card',
                        step.type === 'wait' ? 'text-muted-foreground' : 'text-primary',
                      )}
                    >
                      <Icon aria-hidden className="size-4" />
                    </span>
                    <div className="min-w-0 rounded-xl border bg-card p-3">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <h4 className="font-medium text-sm">{labels.types[step.type]}</h4>
                        <span className="text-muted-foreground text-xs">
                          {labels.stepHeading.replace('{n}', n).replace('{day}', String(daysAt[i]))}
                        </span>
                        {here > 0 && (
                          <Badge variant="outline" className="font-normal">
                            {labels.here.replace('{count}', String(here))}
                          </Badge>
                        )}
                        <span className="ml-auto flex">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            aria-label={labels.moveUp.replace('{n}', n)}
                            disabled={i === 0}
                            onClick={() => move(i, -1)}
                          >
                            <ArrowUpIcon aria-hidden />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            aria-label={labels.moveDown.replace('{n}', n)}
                            disabled={i === steps.length - 1}
                            onClick={() => move(i, 1)}
                          >
                            <ArrowDownIcon aria-hidden />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            aria-label={labels.remove.replace('{n}', n)}
                            onClick={() => change(steps.filter((s) => s.id !== step.id))}
                          >
                            <Trash2Icon aria-hidden />
                          </Button>
                        </span>
                      </div>

                      {step.type === 'wait' && (
                        <div className="mt-2 flex items-center gap-2 text-sm">
                          <NumberField
                            aria-label={labels.waitFor}
                            value={step.days ?? 0}
                            min={1}
                            max={30}
                            onValueChange={(days) =>
                              change(
                                steps.map((s) =>
                                  s.id === step.id ? { ...s, days: days ?? 1 } : s,
                                ),
                              )
                            }
                            className="w-28"
                          />
                          <span className="text-muted-foreground">{labels.days}</span>
                        </div>
                      )}
                      {(step.type === 'call' || step.type === 'task') && (
                        <p className="mt-1 text-sm">{step.title}</p>
                      )}
                      {step.variants && (
                        <ul className="mt-2 grid grid-cols-[minmax(0,1fr)] gap-2">
                          {step.variants.map((v, k) => (
                            <li key={v.id} className="rounded-lg bg-muted/50 p-2.5">
                              <p className="flex items-center gap-2 text-sm">
                                {tested && (
                                  <span className="grid size-5 shrink-0 place-items-center rounded bg-background font-semibold text-xs">
                                    {String.fromCharCode(65 + k)}
                                  </span>
                                )}
                                <span className="min-w-0 flex-1 truncate">{v.subject}</span>
                                {best === v && v.sent > 0 && (
                                  <Badge className="shrink-0">{labels.winner}</Badge>
                                )}
                              </p>
                              <dl className="mt-2 grid grid-cols-2 gap-3 text-xs">
                                {(
                                  [
                                    [labels.opens, rate(v.opened, v.sent)],
                                    [labels.replies, rate(v.replied, v.sent)],
                                  ] as const
                                ).map(([term, value]) => (
                                  <div key={term} className="grid gap-1">
                                    <div className="flex justify-between gap-2">
                                      <dt className="text-muted-foreground">{term}</dt>
                                      <dd className="font-medium tabular-nums">
                                        {formatPercent.format(value)}
                                      </dd>
                                    </div>
                                    <div aria-hidden className="h-1.5 rounded-full bg-background">
                                      <div
                                        className="h-full rounded-full bg-primary"
                                        style={{ width: `${value * 100}%` }}
                                      />
                                    </div>
                                  </div>
                                ))}
                              </dl>
                            </li>
                          ))}
                          {!tested && (
                            <li>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  change(
                                    steps.map((s) =>
                                      s.id === step.id
                                        ? {
                                            ...s,
                                            variants: [
                                              ...(s.variants ?? []),
                                              {
                                                id: 'b',
                                                subject: s.variants?.[0]?.subject ?? '',
                                                sent: 0,
                                                opened: 0,
                                                replied: 0,
                                              },
                                            ],
                                          }
                                        : s,
                                    ),
                                  )
                                }
                              >
                                <SplitIcon aria-hidden />
                                {labels.addVariant}
                              </Button>
                            </li>
                          )}
                        </ul>
                      )}
                    </div>
                  </li>
                )
              })}
            </ol>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="mt-4 ml-[3.25rem]">
                  <PlusIcon aria-hidden />
                  {labels.addStep}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {(Object.keys(icons) as SequenceStepType[]).map((type) => {
                  const Icon = icons[type]
                  return (
                    <DropdownMenuItem key={type} onSelect={() => add(type)}>
                      <Icon aria-hidden />
                      {labels.types[type]}
                    </DropdownMenuItem>
                  )
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <aside className="h-fit rounded-xl border bg-card p-4">
            <h3 id={`${id}-people`} className="mb-3 font-medium">
              {labels.enrolled}
            </h3>
            <ChipGroup
              type="single"
              size="sm"
              aria-label={labels.filter}
              value={status}
              onValueChange={(value) => setStatus(value as EnrollmentStatus | '')}
              className="mb-3"
            >
              {statuses.map((s) => (
                <ChipGroupItem key={s} value={s}>
                  {labels.statuses[s]}
                </ChipGroupItem>
              ))}
            </ChipGroup>
            {people.length === 0 ? (
              <p className="py-4 text-center text-muted-foreground text-sm">{labels.nobody}</p>
            ) : (
              <ul aria-labelledby={`${id}-people`} className="grid gap-3">
                {people.map((person) => {
                  const index = steps.findIndex((s) => s.id === person.step)
                  const step = steps[index]
                  return (
                    <li key={person.id} className="flex items-center gap-3 text-sm">
                      <Avatar>
                        <AvatarFallback className="text-xs">{initials(person.name)}</AvatarFallback>
                      </Avatar>
                      <span className="grid min-w-0 flex-1">
                        <span className="truncate font-medium">{person.name}</span>
                        <span className="truncate text-muted-foreground text-xs">
                          {person.company}
                          {step &&
                            ` · ${labels.stepHeading
                              .replace('{n}', String(index + 1))
                              .replace('{day}', String(daysAt[index]))}`}
                        </span>
                      </span>
                      <Badge variant={statusVariant[person.status]}>
                        {labels.statuses[person.status]}
                      </Badge>
                    </li>
                  )
                })}
              </ul>
            )}
          </aside>
        </div>
      </div>
    </section>
  )
}

export { Crm05 }
