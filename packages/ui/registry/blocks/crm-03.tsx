'use client'

import { CheckIcon, PlusIcon, Trash2Icon, TrophyIcon, XCircleIcon } from 'lucide-react'
import * as React from 'react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NumberField } from '@/components/ui/number-field'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

export interface DealStage {
  id: string
  label: string
  /** The chance a deal here closes, from 0 to 1. */
  probability: number
}

export interface DealLineItem {
  id: string
  name: string
  /** Price of one unit. */
  price: number
  quantity: number
}

export type StakeholderRole = 'decision' | 'champion' | 'influencer' | 'blocker'
export type StakeholderSentiment = 'positive' | 'neutral' | 'negative'

export interface DealStakeholder {
  id: string
  name: string
  title: string
  role: StakeholderRole
  sentiment: StakeholderSentiment
}

export interface DealTask {
  id: string
  title: string
  /** ISO date. */
  due?: string
  done?: boolean
}

export type DealOutcome = 'won' | 'lost'

export interface Crm03Labels {
  stages: string
  amount: string
  closeDate: string
  probability: string
  owner: string
  markWon: string
  markLost: string
  /** `{reason}` is replaced. */
  won: string
  /** `{reason}` is replaced. */
  lost: string
  reopen: string
  products: string
  product: string
  price: string
  quantity: string
  total: string
  /** `{name}` is replaced. */
  remove: string
  stakeholders: string
  roles: Record<StakeholderRole, string>
  sentiments: Record<StakeholderSentiment, string>
  nextSteps: string
  newTask: string
  addTask: string
  /** Dialog titles. */
  wonTitle: string
  lostTitle: string
  reasonPrompt: string
  note: string
  confirm: string
  cancel: string
}

export interface Crm03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  name?: string
  company?: string
  owner?: string
  /** Expected close, as an ISO date. */
  closeDate?: string
  /** From first contact to the last step before closing. */
  stages?: DealStage[]
  defaultStage?: string
  lineItems?: DealLineItem[]
  stakeholders?: DealStakeholder[]
  tasks?: DealTask[]
  /** The reasons offered when the deal is closed either way. */
  reasons?: Record<DealOutcome, string[]>
  onStageChange?: (stageId: string) => void
  /** Called when the deal is closed, with the picked reason and the note; `null` on reopen. */
  onOutcomeChange?: (outcome: DealOutcome | null, reason?: string, note?: string) => void
  onLineItemsChange?: (items: DealLineItem[]) => void
  onTasksChange?: (tasks: DealTask[]) => void
  currency?: string
  locale?: string
  labels?: Partial<Crm03Labels>
}

const defaultLabels: Crm03Labels = {
  stages: 'Deal stage',
  amount: 'Amount',
  closeDate: 'Close date',
  probability: 'Probability',
  owner: 'Owner',
  markWon: 'Mark won',
  markLost: 'Mark lost',
  won: 'Won · {reason}',
  lost: 'Lost · {reason}',
  reopen: 'Reopen',
  products: 'Products',
  product: 'Product',
  price: 'Price',
  quantity: 'Quantity',
  total: 'Total',
  remove: 'Remove {name}',
  stakeholders: 'Stakeholders',
  roles: {
    decision: 'Decision maker',
    champion: 'Champion',
    influencer: 'Influencer',
    blocker: 'Blocker',
  },
  sentiments: { positive: 'Supportive', neutral: 'Neutral', negative: 'Opposed' },
  nextSteps: 'Next steps',
  newTask: 'New task',
  addTask: 'Add task',
  wonTitle: 'Mark the deal won',
  lostTitle: 'Mark the deal lost',
  reasonPrompt: 'What decided it?',
  note: 'Note',
  confirm: 'Close deal',
  cancel: 'Cancel',
}

const defaultStages: DealStage[] = [
  { id: 'qualified', label: 'Qualified', probability: 0.2 },
  { id: 'demo', label: 'Demo', probability: 0.4 },
  { id: 'proposal', label: 'Proposal', probability: 0.6 },
  { id: 'negotiation', label: 'Negotiation', probability: 0.8 },
]

const defaultLineItems: DealLineItem[] = [
  { id: 'l1', name: 'Business plan, seat per year', price: 480, quantity: 40 },
  { id: 'l2', name: 'Reporting add-on', price: 2400, quantity: 1 },
  { id: 'l3', name: 'Onboarding package', price: 3500, quantity: 1 },
]

const defaultStakeholders: DealStakeholder[] = [
  {
    id: 's1',
    name: 'Jonas Berg',
    title: 'CFO',
    role: 'decision',
    sentiment: 'neutral',
  },
  {
    id: 's2',
    name: 'Maya Chen',
    title: 'Head of Operations',
    role: 'champion',
    sentiment: 'positive',
  },
  {
    id: 's3',
    name: 'Aisha Khan',
    title: 'Team lead, support',
    role: 'influencer',
    sentiment: 'positive',
  },
  {
    id: 's4',
    name: 'Rafael Gómez',
    title: 'IT administrator',
    role: 'blocker',
    sentiment: 'negative',
  },
]

const defaultTasks: DealTask[] = [
  { id: 't1', title: 'Send the security questionnaire', due: '2026-12-22', done: true },
  { id: 't2', title: 'Book a call with IT about single sign-on', due: '2026-12-29' },
  { id: 't3', title: 'Send the revised order form to Jonas', due: '2027-01-05' },
]

const defaultReasons: Record<DealOutcome, string[]> = {
  won: ['Product fit', 'Price', 'Relationship', 'Timing'],
  lost: ['Price', 'Went with a competitor', 'No budget', 'No decision', 'Missing feature'],
}

const roles: StakeholderRole[] = ['decision', 'champion', 'influencer', 'blocker']

const sentimentDot: Record<StakeholderSentiment, string> = {
  positive: 'bg-emerald-500',
  neutral: 'bg-amber-500',
  negative: 'bg-destructive',
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

/**
 * A deal page. A stage bar moves the deal along and sets its odds; the amount adds up from the
 * product lines, whose quantities you change in place; the stakeholders sit by their role with
 * how they feel about it; and next steps tick off or grow. Closing the deal either way asks why
 * in a dialog, and a closed deal can be reopened.
 */
function Crm03({
  name = 'Northwind · 40 seats',
  company = 'Northwind',
  owner = 'Ana Ruiz',
  closeDate = '2027-01-15',
  stages = defaultStages,
  defaultStage = 'proposal',
  lineItems: lineItemsProp = defaultLineItems,
  stakeholders = defaultStakeholders,
  tasks: tasksProp = defaultTasks,
  reasons = defaultReasons,
  onStageChange,
  onOutcomeChange,
  onLineItemsChange,
  onTasksChange,
  currency = 'USD',
  locale = 'en-US',
  labels: labelsProp,
  className,
  ...props
}: Crm03Props) {
  const labels = {
    ...defaultLabels,
    ...labelsProp,
    roles: { ...defaultLabels.roles, ...labelsProp?.roles },
    sentiments: { ...defaultLabels.sentiments, ...labelsProp?.sentiments },
  }
  const id = React.useId()
  const [stage, setStage] = React.useState(defaultStage)
  const [items, setItems] = React.useState(lineItemsProp)
  const [tasks, setTasks] = React.useState(tasksProp)
  const [taskDraft, setTaskDraft] = React.useState('')
  const [closed, setClosed] = React.useState<{ outcome: DealOutcome; reason: string } | null>(null)
  const [closing, setClosing] = React.useState<DealOutcome | null>(null)
  const [reason, setReason] = React.useState('')
  const [note, setNote] = React.useState('')

  const stageIndex = stages.findIndex((s) => s.id === stage)
  const amount = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const probability = closed
    ? closed.outcome === 'won'
      ? 1
      : 0
    : (stages[stageIndex]?.probability ?? 0)
  const formatMoney = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  })
  const formatPercent = new Intl.NumberFormat(locale, { style: 'percent' })
  const formatDate = new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })

  const changeItems = (next: DealLineItem[]) => {
    setItems(next)
    onLineItemsChange?.(next)
  }
  const changeTasks = (next: DealTask[]) => {
    setTasks(next)
    onTasksChange?.(next)
  }
  const openClosing = (outcome: DealOutcome) => {
    setReason(reasons[outcome][0] ?? '')
    setNote('')
    setClosing(outcome)
  }

  return (
    <section
      data-slot="block-crm-03"
      aria-labelledby={`${id}-name`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 @xl:px-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-muted-foreground text-sm">{company}</p>
            <h2 id={`${id}-name`} className="text-heading">
              {name}
            </h2>
          </div>
          {closed ? (
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium text-sm',
                  closed.outcome === 'won'
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-destructive/10 text-destructive',
                )}
              >
                {closed.outcome === 'won' ? (
                  <TrophyIcon aria-hidden className="size-4" />
                ) : (
                  <XCircleIcon aria-hidden className="size-4" />
                )}
                {labels[closed.outcome].replace('{reason}', closed.reason)}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setClosed(null)
                  onOutcomeChange?.(null)
                }}
              >
                {labels.reopen}
              </Button>
            </div>
          ) : (
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => openClosing('lost')}>
                <XCircleIcon aria-hidden />
                {labels.markLost}
              </Button>
              <Button size="sm" onClick={() => openClosing('won')}>
                <TrophyIcon aria-hidden />
                {labels.markWon}
              </Button>
            </div>
          )}
        </header>

        <nav aria-label={labels.stages}>
          <ol className="grid auto-cols-fr grid-flow-col gap-1">
            {stages.map((s, i) => {
              const done = closed?.outcome === 'won' || i < stageIndex
              const current = !closed && i === stageIndex
              return (
                <li key={s.id} className="min-w-0">
                  <button
                    type="button"
                    disabled={closed != null}
                    aria-current={current ? 'step' : undefined}
                    onClick={() => {
                      setStage(s.id)
                      onStageChange?.(s.id)
                    }}
                    className={cn(
                      'relative flex h-9 w-full items-center justify-center gap-1.5 truncate px-2 font-medium text-xs outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-default @xl:text-sm pointer-coarse:after:absolute pointer-coarse:after:-inset-y-1',
                      i === 0 && 'rounded-l-lg',
                      i === stages.length - 1 && 'rounded-r-lg',
                      current
                        ? 'bg-primary text-primary-foreground'
                        : done
                          ? 'bg-primary/20 text-foreground hover:bg-primary/30'
                          : 'bg-muted text-muted-foreground hover:bg-accent',
                    )}
                  >
                    {done && <CheckIcon aria-hidden className="size-3.5 shrink-0" />}
                    <span className="truncate">{s.label}</span>
                  </button>
                </li>
              )
            })}
          </ol>
        </nav>

        <dl className="grid grid-cols-2 gap-4 @3xl:grid-cols-4">
          {[
            [labels.amount, formatMoney.format(amount)],
            [labels.closeDate, formatDate.format(new Date(closeDate))],
            [labels.probability, formatPercent.format(probability)],
            [labels.owner, owner],
          ].map(([term, value]) => (
            <div key={term} className="rounded-xl border bg-card p-4">
              <dt className="text-muted-foreground text-sm">{term}</dt>
              <dd className="mt-1 truncate font-semibold text-xl tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="grid gap-6 @4xl:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="flex min-w-0 flex-col gap-6">
            <div className="rounded-xl border bg-card">
              <h3 className="px-4 pt-4 font-medium">{labels.products}</h3>
              <div className="mt-2 overflow-x-auto">
                <table className="w-full min-w-[34rem] text-sm">
                  <thead className="text-left text-muted-foreground">
                    <tr className="border-b">
                      <th scope="col" className="px-4 py-2 font-medium">
                        {labels.product}
                      </th>
                      <th scope="col" className="px-4 py-2 text-right font-medium">
                        {labels.price}
                      </th>
                      <th scope="col" className="px-4 py-2 font-medium">
                        {labels.quantity}
                      </th>
                      <th scope="col" className="px-4 py-2 text-right font-medium">
                        {labels.total}
                      </th>
                      <td className="w-12" />
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item.id} className="border-b">
                        <td className="px-4 py-2 font-medium">{item.name}</td>
                        <td className="px-4 py-2 text-right tabular-nums">
                          {formatMoney.format(item.price)}
                        </td>
                        <td className="px-4 py-2">
                          <NumberField
                            aria-label={`${labels.quantity}, ${item.name}`}
                            value={item.quantity}
                            min={1}
                            onValueChange={(quantity) =>
                              changeItems(
                                items.map((x) =>
                                  x.id === item.id ? { ...x, quantity: quantity ?? 1 } : x,
                                ),
                              )
                            }
                            className="w-28"
                          />
                        </td>
                        <td className="px-4 py-2 text-right font-medium tabular-nums">
                          {formatMoney.format(item.price * item.quantity)}
                        </td>
                        <td className="px-2 py-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8"
                            aria-label={labels.remove.replace('{name}', item.name)}
                            onClick={() => changeItems(items.filter((x) => x.id !== item.id))}
                          >
                            <Trash2Icon aria-hidden />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <th scope="row" colSpan={3} className="px-4 py-3 text-left font-medium">
                        {labels.total}
                      </th>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">
                        {formatMoney.format(amount)}
                      </td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            <div className="rounded-xl border bg-card p-4">
              <h3 className="mb-3 font-medium">{labels.stakeholders}</h3>
              <div className="grid gap-3 @xl:grid-cols-2">
                {roles.map((role) => {
                  const list = stakeholders.filter((s) => s.role === role)
                  return (
                    <div key={role} className="rounded-lg bg-muted/50 p-3">
                      <h4 className="mb-2 font-medium text-muted-foreground text-xs uppercase tracking-wide">
                        {labels.roles[role]}
                      </h4>
                      <ul className="grid gap-2">
                        {list.map((s) => (
                          <li
                            key={s.id}
                            className="flex items-center gap-2.5 rounded-lg border bg-card p-2"
                          >
                            <Avatar>
                              <AvatarFallback className="text-xs">
                                {initials(s.name)}
                              </AvatarFallback>
                            </Avatar>
                            <span className="grid min-w-0 flex-1 text-sm">
                              <span className="truncate font-medium">{s.name}</span>
                              <span className="truncate text-muted-foreground text-xs">
                                {s.title}
                              </span>
                            </span>
                            <span className="flex shrink-0 items-center gap-1.5 text-xs">
                              <span
                                aria-hidden
                                className={cn('size-2 rounded-full', sentimentDot[s.sentiment])}
                              />
                              {labels.sentiments[s.sentiment]}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="h-fit rounded-xl border bg-card p-4">
            <h3 id={`${id}-tasks`} className="mb-3 font-medium">
              {labels.nextSteps}
            </h3>
            <ul aria-labelledby={`${id}-tasks`} className="grid gap-2">
              {tasks.map((task) => (
                <li key={task.id} className="flex items-start gap-3">
                  <Checkbox
                    id={`${id}-${task.id}`}
                    checked={!!task.done}
                    onCheckedChange={(on) =>
                      changeTasks(tasks.map((t) => (t.id === task.id ? { ...t, done: !!on } : t)))
                    }
                    className="mt-0.5"
                  />
                  <label htmlFor={`${id}-${task.id}`} className="grid min-w-0 text-sm">
                    <span className={cn(task.done && 'text-muted-foreground line-through')}>
                      {task.title}
                    </span>
                    {task.due && (
                      <span className="text-muted-foreground text-xs">
                        {formatDate.format(new Date(task.due))}
                      </span>
                    )}
                  </label>
                </li>
              ))}
            </ul>
            <form
              className="mt-4 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                const title = taskDraft.trim()
                if (!title) return
                changeTasks([...tasks, { id: `t${Date.now()}`, title }])
                setTaskDraft('')
              }}
            >
              <Input
                aria-label={labels.newTask}
                placeholder={labels.newTask}
                value={taskDraft}
                onChange={(e) => setTaskDraft(e.target.value)}
                className="h-8"
              />
              <Button
                type="submit"
                variant="outline"
                size="icon"
                className="size-8"
                aria-label={labels.addTask}
              >
                <PlusIcon aria-hidden />
              </Button>
            </form>
          </div>
        </div>
      </div>

      <Dialog open={closing != null} onOpenChange={(open) => !open && setClosing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{closing === 'won' ? labels.wonTitle : labels.lostTitle}</DialogTitle>
            <DialogDescription>{name}</DialogDescription>
          </DialogHeader>
          <form
            id={`${id}-close`}
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault()
              if (!closing || !reason) return
              setClosed({ outcome: closing, reason })
              onOutcomeChange?.(closing, reason, note.trim() || undefined)
              setClosing(null)
            }}
          >
            <fieldset className="grid gap-3">
              <legend className="mb-3 font-medium text-sm">{labels.reasonPrompt}</legend>
              <RadioGroup value={reason} onValueChange={setReason}>
                {(closing ? reasons[closing] : []).map((r, i) => (
                  <div key={r} className="flex items-center gap-2">
                    <RadioGroupItem id={`${id}-reason-${i}`} value={r} />
                    <Label htmlFor={`${id}-reason-${i}`} className="font-normal">
                      {r}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </fieldset>
            <div className="grid gap-2">
              <Label htmlFor={`${id}-note`}>{labels.note}</Label>
              <Textarea
                id={`${id}-note`}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={3}
              />
            </div>
          </form>
          <DialogFooter>
            <Button variant="outline" onClick={() => setClosing(null)}>
              {labels.cancel}
            </Button>
            <Button type="submit" form={`${id}-close`} disabled={!reason}>
              {labels.confirm}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}

export { Crm03 }
