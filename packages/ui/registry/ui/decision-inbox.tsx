'use client'

import {
  CheckIcon,
  ChevronRightIcon,
  CircleCheckIcon,
  ClockIcon,
  Undo2Icon,
  XIcon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Kbd } from '@/components/ui/kbd'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export type DecisionRisk = 'low' | 'medium' | 'high'

export interface DecisionOption {
  id: string
  label: string
}

export interface DecisionItem {
  id: string
  /** The agent that asks. */
  agent: string
  /** What it wants to do, in one line. */
  action: string
  /** Why it wants to. */
  reason?: string
  risk: DecisionRisk
  /** Opens under the item: the diff, the email, the rows it would touch. */
  preview?: React.ReactNode
  /** More choices, shown beside Reject and Approve. */
  options?: DecisionOption[]
  /** Asks for a written answer: the question labels the field, and Send takes Approve's place. */
  question?: string
  /** When the agent stops waiting, as `Date.now()`. After it, the item can't be decided. */
  expiresAt?: number
}

export interface Decision {
  /** `approve`, `reject`, `answer` or the id of one of the item's options. */
  choice: string
  /** What was written, for an item with a question. */
  answer?: string
}

export interface DecisionInboxLabels {
  /** Names the list. */
  inbox: string
  waiting: (count: number) => string
  /** Names the agent filter. */
  agents: string
  allAgents: string
  /** Names the risk filter. */
  risks: string
  allRisks: string
  risk: Record<DecisionRisk, string>
  approve: string
  reject: string
  send: string
  details: string
  /** Names each item's checkbox. */
  select: (action: string) => string
  approveSelected: (count: number) => string
  rejectSelected: (count: number) => string
  approveLowRisk: (count: number) => string
  expiresIn: (minutes: number) => string
  expired: string
  /** What a choice did, in the strip and read out. */
  outcome: Record<'approve' | 'reject' | 'answer', string>
  /** The strip after a decision: what was done to which item, or to how many. */
  decided: (outcome: string, subject: string) => string
  decisions: (count: number) => string
  undo: string
  undone: (subject: string) => string
  allClear: string
  allClearHint: string
  noMatch: string
  /** Names the list of keyboard shortcuts. */
  shortcuts: string
  keys: Record<'move' | 'approve' | 'reject' | 'expand' | 'select' | 'undo', string>
}

export const defaultDecisionInboxLabels: DecisionInboxLabels = {
  inbox: 'Decisions',
  waiting: (count) => `${count} waiting`,
  agents: 'Agent',
  allAgents: 'All agents',
  risks: 'Risk',
  allRisks: 'All',
  risk: { low: 'Low risk', medium: 'Medium risk', high: 'High risk' },
  approve: 'Approve',
  reject: 'Reject',
  send: 'Send',
  details: 'Details',
  select: (action) => `Select ${action}`,
  approveSelected: (count) => `Approve ${count}`,
  rejectSelected: (count) => `Reject ${count}`,
  approveLowRisk: (count) => `Approve ${count} low risk`,
  expiresIn: (minutes) => (minutes < 1 ? 'Expires in under a minute' : `Expires in ${minutes} min`),
  expired: 'Expired',
  outcome: { approve: 'Approved', reject: 'Rejected', answer: 'Answered' },
  decided: (outcome, subject) => `${outcome}: ${subject}`,
  decisions: (count) => `${count} decisions`,
  undo: 'Undo',
  undone: (subject) => `Restored: ${subject}`,
  allClear: 'All clear',
  allClearHint: 'Nothing is waiting for you.',
  noMatch: 'Nothing matches these filters.',
  shortcuts: 'Keyboard shortcuts',
  keys: {
    move: 'move',
    approve: 'approve',
    reject: 'reject',
    expand: 'details',
    select: 'select',
    undo: 'undo',
  },
}

/** How long a decision can be undone before it is sent. */
const UNDO_MS = 5000
const LEAVE_MS = 220

const riskTone: Record<DecisionRisk, string> = {
  low: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  medium: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
  high: 'bg-destructive/10 text-destructive',
}

interface Pending {
  decisions: [string, Decision][]
  subject: string
  text: string
}

export interface DecisionInboxProps extends Omit<React.ComponentProps<'section'>, 'children'> {
  /** What is waiting. Drop an item once `onDecide` is called for it. */
  items: DecisionItem[]
  /** Called once a decision can no longer be undone, a few seconds after it is made. */
  onDecide: (id: string, decision: Decision) => void
  labels?: Partial<DecisionInboxLabels>
}

/**
 * The decisions agents left for a person, as one queue to work through. Each item says which
 * agent asks, what it wants to do and why, and how risky it is, and opens to a preview. Filter by
 * agent and risk, triage from the keyboard, or approve every low risk item at once.
 *
 * A decided item slides out and a strip offers Undo for a few seconds; only then does
 * `onDecide` run, so a slip costs nothing. Making the next decision sends the one before.
 */
// Too wide for the row: the filters slide sideways instead of squashing. The padding keeps the focus ring visible.
const scrollGroup =
  '-m-[3px] max-w-[calc(100%+6px)] overflow-x-auto p-[3px] shadow-none! [scrollbar-width:none]'

function DecisionInbox({
  items,
  onDecide,
  labels: labelsProp,
  className,
  ...props
}: DecisionInboxProps) {
  const labels = useLabels('decision-inbox', defaultDecisionInboxLabels, labelsProp)
  const reduced = useReducedMotion()
  const [agent, setAgent] = React.useState('')
  const [risk, setRisk] = React.useState('')
  const [selected, setSelected] = React.useState<string[]>([])
  const [expanded, setExpanded] = React.useState<string[]>([])
  const [answers, setAnswers] = React.useState<Record<string, string>>({})
  const [activeId, setActiveId] = React.useState<string>()
  const [pending, setPending] = React.useState<Pending | null>(null)
  // The strip waits while the pointer or focus is on it.
  const [held, setHeld] = React.useState(false)
  const [announcement, setAnnouncement] = React.useState('')
  const pendingRef = React.useRef<Pending | null>(null)
  const onDecideRef = React.useRef(onDecide)
  const rootRef = React.useRef<HTMLElement>(null)
  const emptyRef = React.useRef<HTMLDivElement>(null)
  const rows = React.useRef(new Map<string, HTMLElement>())
  const leaving = React.useRef(new Set<string>())
  // A row id to focus after the next render, or '' for the empty state.
  const focusAfter = React.useRef<string | null>(null)
  const baseId = React.useId()

  React.useEffect(() => {
    onDecideRef.current = onDecide
  })

  const commit = React.useCallback(() => {
    const p = pendingRef.current
    if (!p) return
    pendingRef.current = null
    setPending(null)
    setHeld(false)
    for (const [id, decision] of p.decisions) onDecideRef.current(id, decision)
  }, [])

  React.useEffect(() => {
    if (!pending || held) return
    const timer = setTimeout(commit, UNDO_MS)
    return () => clearTimeout(timer)
  }, [pending, held, commit])

  // Leaving the page doesn't lose a decision still waiting out its undo, or still sliding out.
  const gone = React.useRef(false)
  React.useEffect(() => {
    gone.current = false
    return () => {
      gone.current = true
      commit()
    }
  }, [commit])

  React.useEffect(() => {
    const target = focusAfter.current
    if (target === null) return
    focusAfter.current = null
    ;(target ? rows.current.get(target) : emptyRef.current)?.focus()
  })

  const [now, setNow] = React.useState(() => Date.now())
  const timed = items.some((i) => i.expiresAt !== undefined)
  React.useEffect(() => {
    if (!timed) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [timed])
  const lapsed = (i: DecisionItem) => i.expiresAt !== undefined && i.expiresAt <= now

  const away = new Set(pending?.decisions.map(([id]) => id))
  const open = items.filter((i) => !away.has(i.id))
  const agents = [...new Set(open.map((i) => i.agent))]
  const agentFilter = agents.includes(agent) ? agent : ''
  const byAgent = open.filter((i) => !agentFilter || i.agent === agentFilter)
  const shown = byAgent.filter((i) => !risk || i.risk === risk)
  const active = shown.some((i) => i.id === activeId) ? activeId : shown[0]?.id
  const chosen = shown.filter((i) => selected.includes(i.id) && !lapsed(i))
  const chosenApprovable = chosen.filter((i) => !i.question)
  const lowRisk = shown.filter((i) => i.risk === 'low' && !i.question && !lapsed(i))

  const decide = (targets: DecisionItem[], choice: string, outcome: string) => {
    const fresh = targets.filter((i) => !leaving.current.has(i.id))
    const first = fresh[0]
    if (!first) return
    for (const i of fresh) leaving.current.add(i.id)
    const ids = new Set(fresh.map((i) => i.id))
    const last = Math.max(...fresh.map((i) => shown.indexOf(i)))
    // Focus goes on to the next item still open, or back to the one before.
    const next =
      shown.slice(last + 1).find((i) => !ids.has(i.id)) ??
      shown
        .slice(0, last)
        .reverse()
        .find((i) => !ids.has(i.id))
    const hadFocus = rootRef.current?.contains(document.activeElement)
    const subject = fresh.length === 1 ? first.action : labels.decisions(fresh.length)
    const settle = () => {
      commit()
      for (const i of fresh) leaving.current.delete(i.id)
      const p: Pending = {
        decisions: fresh.map((i) => [
          i.id,
          choice === 'answer' ? { choice, answer: answers[i.id]?.trim() } : { choice },
        ]),
        subject,
        text: labels.decided(outcome, subject),
      }
      pendingRef.current = p
      if (gone.current) return commit()
      setPending(p)
      setSelected((s) => s.filter((id) => !ids.has(id)))
      setAnnouncement(p.text)
      setActiveId(next?.id)
      if (hadFocus) focusAfter.current = next?.id ?? ''
    }
    const els = reduced
      ? []
      : fresh
          .map((i) => rows.current.get(i.id))
          .filter((el): el is HTMLElement => typeof el?.animate === 'function')
    if (!els.length) return settle()
    for (const el of els) {
      el.style.overflow = 'hidden'
      el.animate(
        [
          { opacity: 1, height: `${el.offsetHeight}px`, translate: '0 0' },
          { opacity: 0, height: '0px', translate: '1.5rem 0' },
        ],
        { duration: LEAVE_MS, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' },
      )
    }
    // A timer, not the animation's end: a paused or frozen timeline must not hold a decision.
    setTimeout(settle, LEAVE_MS)
  }

  const undo = () => {
    const p = pendingRef.current
    if (!p) return
    pendingRef.current = null
    setPending(null)
    setHeld(false)
    setAnnouncement(labels.undone(p.subject))
    const first = p.decisions[0]?.[0]
    setActiveId(first)
    focusAfter.current = first ?? null
  }

  const toggle = (list: string[], id: string) =>
    list.includes(id) ? list.filter((x) => x !== id) : [...list, id]

  const fieldId = (id: string) => `${baseId}-${id}-answer`

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    const target = e.target as HTMLElement
    if (target.closest('input, textarea, select, [contenteditable="true"]')) return
    const index = shown.findIndex((i) => i.id === active)
    const item = shown[index]
    const onRow = target.getAttribute('role') === 'row'
    const move = (to: number) => {
      const n = shown[Math.max(0, Math.min(shown.length - 1, to))]
      if (!n) return
      setActiveId(n.id)
      rows.current.get(n.id)?.focus()
    }
    const ready = item && !lapsed(item)
    switch (e.key) {
      case 'j':
      case 'ArrowDown':
        move(index + 1)
        break
      case 'k':
      case 'ArrowUp':
        move(index - 1)
        break
      case 'Home':
        move(0)
        break
      case 'End':
        move(shown.length - 1)
        break
      case 'a':
        if (!ready) return
        if (item.question) document.getElementById(fieldId(item.id))?.focus()
        else decide([item], 'approve', labels.outcome.approve)
        break
      case 'r':
        if (!ready) return
        decide([item], 'reject', labels.outcome.reject)
        break
      case 'z':
        undo()
        break
      case 'Enter':
        if (!onRow || !item?.preview) return
        setExpanded((list) => toggle(list, item.id))
        break
      case 'x':
      case ' ':
        if (!item || (e.key === ' ' && !onRow) || lapsed(item)) return
        setSelected((list) => toggle(list, item.id))
        break
      default:
        return
    }
    e.preventDefault()
  }

  return (
    <section
      ref={rootRef}
      data-slot="decision-inbox"
      aria-label={labels.inbox}
      className={cn('flex flex-col gap-3 text-sm', className)}
      {...props}
    >
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto font-medium">{labels.waiting(open.length)}</p>
        {agents.length > 1 && (
          <ToggleGroup
            type="single"
            size="sm"
            variant="outline"
            aria-label={labels.agents}
            value={agentFilter || 'all'}
            onValueChange={(v) => setAgent(v === 'all' ? '' : v)}
            className={scrollGroup}
          >
            <ToggleGroupItem value="all" className="shrink-0 basis-auto px-2.5">
              {labels.allAgents}
            </ToggleGroupItem>
            {agents.map((a) => (
              <ToggleGroupItem key={a} value={a} className="shrink-0 basis-auto px-2.5">
                {a}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        )}
        <ToggleGroup
          type="single"
          size="sm"
          variant="outline"
          aria-label={labels.risks}
          value={risk || 'all'}
          onValueChange={(v) => setRisk(v === 'all' ? '' : v)}
          className={scrollGroup}
        >
          <ToggleGroupItem value="all" className="shrink-0 basis-auto gap-1.5 px-2.5">
            {labels.allRisks}
            <span className="text-muted-foreground tabular-nums">{byAgent.length}</span>
          </ToggleGroupItem>
          {(['low', 'medium', 'high'] as const).map((r) => (
            <ToggleGroupItem key={r} value={r} className="shrink-0 basis-auto gap-1.5 px-2.5">
              {labels.risk[r]}
              <span className="text-muted-foreground tabular-nums">
                {byAgent.filter((i) => i.risk === r).length}
              </span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      {(chosen.length > 0 || lowRisk.length > 1) && (
        <div className="flex flex-wrap justify-end gap-2">
          {chosen.length > 0 ? (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={() => decide(chosen, 'reject', labels.outcome.reject)}
              >
                <XIcon aria-hidden="true" />
                {labels.rejectSelected(chosen.length)}
              </Button>
              <Button
                size="sm"
                disabled={!chosenApprovable.length}
                onClick={() => decide(chosenApprovable, 'approve', labels.outcome.approve)}
              >
                <CheckIcon aria-hidden="true" />
                {labels.approveSelected(chosenApprovable.length)}
              </Button>
            </>
          ) : (
            <Button
              size="sm"
              variant="outline"
              onClick={() => decide(lowRisk, 'approve', labels.outcome.approve)}
            >
              <CheckIcon aria-hidden="true" />
              {labels.approveLowRisk(lowRisk.length)}
            </Button>
          )}
        </div>
      )}

      {shown.length === 0 ? (
        <div
          ref={emptyRef}
          tabIndex={-1}
          className="flex flex-col items-center gap-1 rounded-xl border border-dashed px-4 py-10 text-center outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {open.length === 0 ? (
            <>
              <CircleCheckIcon aria-hidden="true" className="mb-1 size-6 text-emerald-600" />
              <p className="font-medium">{labels.allClear}</p>
              <p className="text-muted-foreground">{labels.allClearHint}</p>
            </>
          ) : (
            <p className="text-muted-foreground">{labels.noMatch}</p>
          )}
        </div>
      ) : (
        // biome-ignore lint/a11y/useSemanticElements: rows are cards that wrap and animate, which a table would not do simply
        <div
          role="grid"
          aria-label={labels.inbox}
          aria-multiselectable="true"
          onKeyDown={onKeyDown}
          className="flex flex-col gap-2"
        >
          {shown.map((item) => {
            const id = `${baseId}-${item.id}`
            const isOpen = expanded.includes(item.id)
            const isSelected = selected.includes(item.id)
            const over = lapsed(item)
            const answer = answers[item.id] ?? ''
            const send = () => answer.trim() && decide([item], 'answer', labels.outcome.answer)
            const left = item.expiresAt === undefined ? undefined : item.expiresAt - now
            // Whole minutes rounded up, and 0 once under a minute.
            const minutes =
              left === undefined ? undefined : left < 60000 ? 0 : Math.ceil(left / 60000)
            return (
              // biome-ignore lint/a11y/useSemanticElements: a card row, see the grid above
              <div
                key={item.id}
                ref={(el) => {
                  if (el) rows.current.set(item.id, el)
                  else rows.current.delete(item.id)
                }}
                role="row"
                tabIndex={item.id === active ? 0 : -1}
                aria-selected={isSelected}
                aria-labelledby={`${id}-action`}
                aria-describedby={`${id}-meta${item.reason ? ` ${id}-reason` : ''}`}
                onFocus={() => setActiveId(item.id)}
                className={cn(
                  'rounded-xl border bg-card outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                  isSelected && 'border-primary/50 bg-primary/5',
                  over && 'opacity-60',
                )}
              >
                {/* biome-ignore lint/a11y/useFocusableInteractive lint/a11y/useSemanticElements: the row takes focus, its buttons sit in this one cell */}
                <div role="gridcell" className="flex gap-3 p-3">
                  <Checkbox
                    checked={isSelected}
                    disabled={over}
                    onCheckedChange={() => setSelected((list) => toggle(list, item.id))}
                    aria-label={labels.select(item.action)}
                    className="mt-0.5"
                  />
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <p
                      id={`${id}-meta`}
                      className="flex flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground text-xs"
                    >
                      <span
                        className={cn('rounded-full px-2 py-0.5 font-medium', riskTone[item.risk])}
                      >
                        {labels.risk[item.risk]}
                      </span>
                      <span className="font-medium text-foreground">{item.agent}</span>
                      {minutes !== undefined && (
                        <span
                          className={cn(
                            'flex items-center gap-1',
                            (over || minutes < 1) && 'text-destructive',
                          )}
                        >
                          <ClockIcon aria-hidden="true" className="size-3" />
                          {over ? labels.expired : labels.expiresIn(minutes)}
                        </span>
                      )}
                    </p>
                    <p id={`${id}-action`} className="font-medium">
                      {item.action}
                    </p>
                    {item.reason && (
                      <p id={`${id}-reason`} className="text-muted-foreground">
                        {item.reason}
                      </p>
                    )}
                    {item.preview && (
                      <div
                        id={`${id}-preview`}
                        hidden={!isOpen}
                        className="mt-1 max-h-64 overflow-auto rounded-lg border bg-muted/40 p-2.5"
                      >
                        {item.preview}
                      </div>
                    )}
                    {item.question && (
                      <div className="mt-1 flex flex-col gap-1.5">
                        <label htmlFor={fieldId(item.id)} className="text-xs font-medium">
                          {item.question}
                        </label>
                        <input
                          id={fieldId(item.id)}
                          value={answer}
                          disabled={over}
                          onChange={(e) =>
                            setAnswers((prev) => ({ ...prev, [item.id]: e.target.value }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') send()
                          }}
                          className="h-8 rounded-md border border-input bg-background px-2.5 outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50 pointer-coarse:h-11"
                        />
                      </div>
                    )}
                    <div className="flex flex-wrap items-center justify-end gap-1.5 pt-1">
                      {item.preview && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="mr-auto -ml-2"
                          aria-expanded={isOpen}
                          aria-controls={`${id}-preview`}
                          onClick={() => setExpanded((list) => toggle(list, item.id))}
                        >
                          <ChevronRightIcon
                            aria-hidden="true"
                            className={cn(
                              'transition-transform motion-reduce:transition-none',
                              isOpen && 'rotate-90',
                            )}
                          />
                          {labels.details}
                        </Button>
                      )}
                      {item.options?.map((option) => (
                        <Button
                          key={option.id}
                          size="sm"
                          variant="outline"
                          disabled={over}
                          onClick={() => decide([item], option.id, option.label)}
                        >
                          {option.label}
                        </Button>
                      ))}
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={over}
                        onClick={() => decide([item], 'reject', labels.outcome.reject)}
                      >
                        <XIcon aria-hidden="true" />
                        {labels.reject}
                      </Button>
                      {item.question ? (
                        <Button size="sm" disabled={over || !answer.trim()} onClick={send}>
                          {labels.send}
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          disabled={over}
                          onClick={() => decide([item], 'approve', labels.outcome.approve)}
                        >
                          <CheckIcon aria-hidden="true" />
                          {labels.approve}
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <ul
        aria-label={labels.shortcuts}
        className="hidden flex-wrap gap-x-4 gap-y-1 text-muted-foreground text-xs pointer-fine:flex"
      >
        <li className="flex items-center gap-1">
          <Kbd>J</Kbd>
          <Kbd>K</Kbd> {labels.keys.move}
        </li>
        <li className="flex items-center gap-1">
          <Kbd>A</Kbd> {labels.keys.approve}
        </li>
        <li className="flex items-center gap-1">
          <Kbd>R</Kbd> {labels.keys.reject}
        </li>
        <li className="flex items-center gap-1">
          <Kbd>Enter</Kbd> {labels.keys.expand}
        </li>
        <li className="flex items-center gap-1">
          <Kbd>X</Kbd> {labels.keys.select}
        </li>
        <li className="flex items-center gap-1">
          <Kbd>Z</Kbd> {labels.keys.undo}
        </li>
      </ul>

      {pending && (
        // biome-ignore lint/a11y/noStaticElementInteractions: it only pauses the undo countdown
        <div
          onPointerEnter={() => setHeld(true)}
          onPointerLeave={() => setHeld(false)}
          onFocus={() => setHeld(true)}
          onBlur={() => setHeld(false)}
          className="sticky bottom-2 flex max-w-full items-center gap-3 self-center rounded-lg bg-foreground py-1 pr-1 pl-3 text-background shadow-lg"
        >
          <span className="min-w-0 truncate">{pending.text}</span>
          <Button
            size="sm"
            variant="ghost"
            onClick={undo}
            className="text-background hover:bg-background/15 hover:text-background"
          >
            <Undo2Icon aria-hidden="true" />
            {labels.undo}
          </Button>
        </div>
      )}
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </section>
  )
}

export { DecisionInbox }
