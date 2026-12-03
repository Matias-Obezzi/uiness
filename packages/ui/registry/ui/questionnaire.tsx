'use client'

import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface QuestionnaireLabels {
  previous: string
  next: string
  skip: string
  submit: string
  /** Shown under a required question left empty. */
  required: string
  /** Next to the bar, and read out as its value. */
  progress: (current: number, total: number) => string
}

export const defaultQuestionnaireLabels: QuestionnaireLabels = {
  previous: 'Previous',
  next: 'Next',
  skip: 'Skip',
  submit: 'Submit',
  required: 'Please answer this question.',
  progress: (current, total) => `Question ${current} of ${total}`,
}

/** Answers by item name: a string for one choice or text, an array for `multiple`. */
export type QuestionnaireValues = Record<string, string | string[]>

interface ItemConfig {
  el: HTMLFieldSetElement | null
}

/** What render needs from each item, kept in state so it never reads a ref. */
interface ItemMeta {
  applies: boolean
  required: boolean
}

interface QuestionnaireContextValue {
  values: QuestionnaireValues
  setValue: (name: string, value: string | string[]) => void
  active?: string
  invalid: string | null
  current: number
  total: number
  labels: QuestionnaireLabels
  items: React.RefObject<Map<string, ItemConfig>>
  meta: Record<string, ItemMeta>
  register: (name: string) => () => void
  report: (name: string, meta: ItemMeta) => void
  go: (index: number) => void
  skip: () => void
}

const QuestionnaireContext = React.createContext<QuestionnaireContextValue | null>(null)

function useQuestionnaire() {
  const ctx = React.useContext(QuestionnaireContext)
  if (!ctx) throw new Error('Questionnaire parts must be rendered inside <Questionnaire>')
  return ctx
}

interface ItemContextValue {
  name: string
  multiple: boolean
  invalid: boolean
  legendId: string
  descriptionId: string
  errorId: string
}

const ItemContext = React.createContext<ItemContextValue | null>(null)

function useItem() {
  const ctx = React.useContext(ItemContext)
  if (!ctx) throw new Error('Question parts must be rendered inside <QuestionnaireItem>')
  return ctx
}

const ChoiceIndexContext = React.createContext(0)

const isEmpty = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value.length === 0 : !value?.trim()

/** The first control of a question to focus, or its title when it has none. */
function focusItem(el: HTMLFieldSetElement | null | undefined) {
  const target =
    el?.querySelector<HTMLElement>('input:checked') ??
    el?.querySelector<HTMLElement>('input, textarea, select') ??
    el?.querySelector<HTMLElement>('legend')
  target?.focus()
}

export interface QuestionnaireProps
  extends Omit<React.ComponentProps<'form'>, 'onSubmit' | 'defaultValue'> {
  /** Called on the last question with the answers of the questions that apply. */
  onSubmit?: (values: QuestionnaireValues) => void
  /** Answers to start with. */
  defaultValues?: QuestionnaireValues
  /** The shown question, from 0, counting only the ones that apply. */
  index?: number
  defaultIndex?: number
  onIndexChange?: (index: number) => void
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<QuestionnaireLabels>
}

/**
 * A flow of questions shown one at a time. It keeps the answers, checks required questions
 * before moving on, skips the ones whose `when` is false and moves focus with each step.
 */
function Questionnaire({
  onSubmit,
  defaultValues,
  index: indexProp,
  defaultIndex = 0,
  onIndexChange,
  labels: labelsProp,
  className,
  onKeyDown,
  children,
  ...props
}: QuestionnaireProps) {
  const labels = useLabels('questionnaire', defaultQuestionnaireLabels, labelsProp)
  const [values, setValues] = React.useState<QuestionnaireValues>(defaultValues ?? {})
  const [ownIndex, setOwnIndex] = React.useState(defaultIndex)
  const [invalid, setInvalid] = React.useState<string | null>(null)
  const [names, setNames] = React.useState<string[]>([])
  const [meta, setMeta] = React.useState<Record<string, ItemMeta>>({})
  const items = React.useRef(new Map<string, ItemConfig>())
  const focusNext = React.useRef(false)

  const register = React.useCallback((name: string) => {
    const sort = () =>
      setNames(
        [...items.current.entries()]
          .sort(([, a], [, b]) =>
            a.el && b.el && a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_PRECEDING
              ? 1
              : -1,
          )
          .map(([n]) => n),
      )
    sort()
    return () => {
      items.current.delete(name)
      sort()
    }
  }, [])

  const report = React.useCallback((name: string, m: ItemMeta) => {
    setMeta((prev) =>
      prev[name]?.applies === m.applies && prev[name]?.required === m.required
        ? prev
        : { ...prev, [name]: m },
    )
  }, [])

  const applicable = names.filter((n) => meta[n]?.applies ?? true)
  const total = applicable.length
  const current = Math.max(0, Math.min(indexProp ?? ownIndex, total - 1))
  const active = applicable[current]

  const go = (next: number) => {
    setInvalid(null)
    focusNext.current = true
    setOwnIndex(next)
    onIndexChange?.(next)
  }

  React.useEffect(() => {
    if (!focusNext.current || !active) return
    focusNext.current = false
    focusItem(items.current.get(active)?.el)
  }, [active])

  const setValue = (name: string, value: string | string[]) => {
    setValues((v) => ({ ...v, [name]: value }))
    if (invalid === name) setInvalid(null)
  }

  const skip = () => {
    if (!active) return
    setValues(({ [active]: _, ...rest }) => rest)
    go(current + 1)
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!active) return
    if (meta[active]?.required && isEmpty(values[active])) {
      setInvalid(active)
      focusItem(items.current.get(active)?.el)
      return
    }
    if (current < total - 1) return go(current + 1)
    onSubmit?.(
      Object.fromEntries(
        applicable.flatMap((n) => (values[n] === undefined ? [] : [[n, values[n]]])),
      ),
    )
  }

  // A choice's letter picks it while focus is anywhere in the questionnaire but a text field.
  const handleKeyDown = (event: React.KeyboardEvent<HTMLFormElement>) => {
    onKeyDown?.(event)
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return
    if (!/^[a-z]$/i.test(event.key)) return
    const target = event.target as HTMLElement
    if (
      target.closest(
        'input:not([type=radio]):not([type=checkbox]), textarea, select, [contenteditable]',
      )
    )
      return
    const choices = active
      ? items.current
          .get(active)
          ?.el?.querySelectorAll<HTMLInputElement>('[data-slot=questionnaire-choice] input')
      : undefined
    const choice = choices?.[event.key.toUpperCase().charCodeAt(0) - 65]
    if (!choice || choice.disabled) return
    event.preventDefault()
    choice.click()
    choice.focus()
  }

  const context: QuestionnaireContextValue = {
    values,
    setValue,
    active,
    invalid,
    current,
    total,
    labels,
    items,
    meta,
    register,
    report,
    go,
    skip,
  }

  return (
    <QuestionnaireContext.Provider value={context}>
      <form
        data-slot="questionnaire"
        noValidate
        className={cn('flex flex-col gap-6', className)}
        onSubmit={handleSubmit}
        onKeyDown={handleKeyDown}
        {...props}
      >
        {children}
      </form>
    </QuestionnaireContext.Provider>
  )
}

/** "Question 2 of 5" and a bar, counting only the questions that apply. */
function QuestionnaireProgress({ className, ...props }: React.ComponentProps<'div'>) {
  const { current, total, labels } = useQuestionnaire()
  const id = React.useId()
  const text = total ? labels.progress(current + 1, total) : ''
  return (
    <div
      data-slot="questionnaire-progress"
      className={cn('flex flex-col gap-2', className)}
      {...props}
    >
      <span id={id} className="text-muted-foreground text-sm tabular-nums">
        {text}
      </span>
      <div
        role="progressbar"
        aria-labelledby={id}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={total ? current + 1 : 0}
        aria-valuetext={text}
        className="h-1.5 w-full overflow-hidden rounded-full bg-primary/20"
      >
        <div
          className="h-full origin-left bg-primary transition-transform duration-(--duration-normal,200ms) ease-(--easing-standard,cubic-bezier(0.2,0,0,1)) motion-reduce:transition-none"
          style={{ transform: `scaleX(${total ? (current + 1) / total : 0})` }}
        />
      </div>
    </div>
  )
}

export interface QuestionnaireItemProps extends React.ComponentProps<'fieldset'> {
  /** The key of the answer in the values. */
  name: string
  /** Next stays on this question until it is answered. */
  required?: boolean
  /** Checkboxes instead of radios, and an array of answers. */
  multiple?: boolean
  /** Shown only when it returns true. Its answer is left out of the values when it does not. */
  when?: (values: QuestionnaireValues) => boolean
}

/** One question. A `<fieldset>`, hidden and inert while it is not the current one. */
function QuestionnaireItem({
  name,
  required,
  multiple = false,
  when,
  className,
  children,
  ...props
}: QuestionnaireItemProps) {
  const { values, active, invalid, items, register, report } = useQuestionnaire()
  const ref = React.useRef<HTMLFieldSetElement>(null)
  const id = React.useId()
  // Worked out here, where `when` is fresh, and reported as booleans so the parent stays in sync.
  const applies = when ? when(values) : true

  React.useLayoutEffect(() => {
    items.current.set(name, { el: ref.current })
  })
  React.useLayoutEffect(() => register(name), [name, register])
  React.useLayoutEffect(
    () => report(name, { applies, required: !!required }),
    [name, applies, required, report],
  )

  const isActive = active === name
  const item = React.useMemo<ItemContextValue>(
    () => ({
      name,
      multiple,
      invalid: invalid === name,
      legendId: `${id}-legend`,
      descriptionId: `${id}-description`,
      errorId: `${id}-error`,
    }),
    [name, multiple, invalid, id],
  )

  return (
    <ItemContext.Provider value={item}>
      <fieldset
        ref={ref}
        data-slot="questionnaire-item"
        hidden={!isActive}
        inert={!isActive}
        aria-describedby={item.descriptionId}
        className={cn(
          'min-w-0 space-y-4 transition-[opacity,translate] duration-(--duration-normal,200ms) ease-(--easing-standard,cubic-bezier(0.2,0,0,1)) starting:translate-y-2 starting:opacity-0 motion-reduce:transition-none',
          className,
        )}
        {...props}
      >
        {children}
      </fieldset>
    </ItemContext.Provider>
  )
}

/** The question itself, the fieldset's `<legend>`. */
function QuestionnaireTitle({ className, ...props }: React.ComponentProps<'legend'>) {
  const { legendId } = useItem()
  return (
    <legend
      data-slot="questionnaire-title"
      id={legendId}
      tabIndex={-1}
      className={cn('font-semibold text-lg leading-snug outline-none', className)}
      {...props}
    />
  )
}

function QuestionnaireDescription({ className, ...props }: React.ComponentProps<'p'>) {
  const { descriptionId } = useItem()
  return (
    <p
      data-slot="questionnaire-description"
      id={descriptionId}
      className={cn('-mt-2 text-muted-foreground text-sm', className)}
      {...props}
    />
  )
}

/** The list of choices. Gives each one its letter, A for the first. */
function QuestionnaireChoices({ className, children, ...props }: React.ComponentProps<'div'>) {
  return (
    <div data-slot="questionnaire-choices" className={cn('grid gap-2', className)} {...props}>
      {React.Children.toArray(children)
        .filter(React.isValidElement)
        .map((child, i) => (
          <ChoiceIndexContext.Provider key={child.key ?? i} value={i}>
            {child}
          </ChoiceIndexContext.Provider>
        ))}
    </div>
  )
}

export interface QuestionnaireChoiceProps extends Omit<React.ComponentProps<'label'>, 'onChange'> {
  value: string
  disabled?: boolean
}

/** A selectable card around a native radio, or a checkbox when the item is `multiple`. */
function QuestionnaireChoice({
  value,
  disabled,
  className,
  children,
  ...props
}: QuestionnaireChoiceProps) {
  const { values, setValue } = useQuestionnaire()
  const { name, multiple, invalid, errorId } = useItem()
  const letter = String.fromCharCode(65 + React.useContext(ChoiceIndexContext))
  const answer = values[name]
  const checked = multiple ? Array.isArray(answer) && answer.includes(value) : answer === value

  const onChange = () => {
    if (!multiple) return setValue(name, value)
    const list = Array.isArray(answer) ? answer : []
    setValue(name, checked ? list.filter((v) => v !== value) : [...list, value])
  }

  return (
    <label
      data-slot="questionnaire-choice"
      className={cn(
        'group/choice flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-input px-3 py-2 text-sm shadow-xs transition-[color,background-color,border-color,box-shadow] hover:bg-accent has-[:checked]:border-primary has-[:checked]:bg-primary/5 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50 has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50 has-[[aria-invalid=true]]:border-destructive motion-reduce:transition-none dark:bg-input/30',
        className,
      )}
      {...props}
    >
      <input
        type={multiple ? 'checkbox' : 'radio'}
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        onChange={onChange}
        aria-keyshortcuts={letter}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? errorId : undefined}
        className="sr-only"
      />
      <span
        aria-hidden="true"
        className="flex size-6 shrink-0 items-center justify-center rounded-md border bg-background font-medium font-sans text-muted-foreground text-xs group-has-[:checked]/choice:border-primary group-has-[:checked]/choice:bg-primary group-has-[:checked]/choice:text-primary-foreground"
      >
        {letter}
      </span>
      <span className="min-w-0">{children}</span>
    </label>
  )
}

/** A free text answer, named by the question's title. */
function QuestionnaireInput({
  onChange,
  ...props
}: Omit<React.ComponentProps<typeof Input>, 'name' | 'value'>) {
  const { values, setValue } = useQuestionnaire()
  const { name, invalid, legendId, errorId } = useItem()
  const answer = values[name]
  return (
    <Input
      data-slot="questionnaire-input"
      name={name}
      value={typeof answer === 'string' ? answer : ''}
      onChange={(event) => {
        onChange?.(event)
        setValue(name, event.target.value)
      }}
      aria-labelledby={legendId}
      aria-invalid={invalid || undefined}
      aria-describedby={invalid ? errorId : undefined}
      {...props}
    />
  )
}

/** The message of a required question left empty. Renders nothing otherwise. */
function QuestionnaireError({ className, children, ...props }: React.ComponentProps<'p'>) {
  const { labels } = useQuestionnaire()
  const { invalid, errorId } = useItem()
  if (!invalid) return null
  return (
    <p
      data-slot="questionnaire-error"
      id={errorId}
      className={cn('font-medium text-destructive text-sm', className)}
      {...props}
    >
      {children ?? labels.required}
    </p>
  )
}

/** The row of buttons under the questions. */
function QuestionnaireActions({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="questionnaire-actions"
      className={cn('flex flex-wrap items-center gap-2', className)}
      {...props}
    />
  )
}

type ActionProps = React.ComponentProps<typeof Button>

/** Back to the question before. Not shown on the first one. */
function QuestionnairePrevious({ children, onClick, ...props }: ActionProps) {
  const { current, go, labels } = useQuestionnaire()
  if (current === 0) return null
  return (
    <Button
      data-slot="questionnaire-previous"
      type="button"
      variant="outline"
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) go(current - 1)
      }}
      {...props}
    >
      {children ?? labels.previous}
    </Button>
  )
}

/** Leaves an optional question empty and moves on. Not shown on required or last questions. */
function QuestionnaireSkip({ children, onClick, ...props }: ActionProps) {
  const { active, current, total, meta, skip, labels } = useQuestionnaire()
  if (!active || current >= total - 1 || meta[active]?.required) return null
  return (
    <Button
      data-slot="questionnaire-skip"
      type="button"
      variant="ghost"
      onClick={(event) => {
        onClick?.(event)
        if (!event.defaultPrevented) skip()
      }}
      {...props}
    >
      {children ?? labels.skip}
    </Button>
  )
}

/** Checks the question and moves on. Enter in a text answer does the same. */
function QuestionnaireNext({ children, ...props }: ActionProps) {
  const { current, total, labels } = useQuestionnaire()
  if (current >= total - 1) return null
  return (
    <Button data-slot="questionnaire-next" type="submit" {...props}>
      {children ?? labels.next}
    </Button>
  )
}

/** Shown on the last question in place of Next. Calls `onSubmit` with the answers. */
function QuestionnaireSubmit({ children, ...props }: ActionProps) {
  const { current, total, labels } = useQuestionnaire()
  if (!total || current < total - 1) return null
  return (
    <Button data-slot="questionnaire-submit" type="submit" {...props}>
      {children ?? labels.submit}
    </Button>
  )
}

export {
  Questionnaire,
  QuestionnaireActions,
  QuestionnaireChoice,
  QuestionnaireChoices,
  QuestionnaireDescription,
  QuestionnaireError,
  QuestionnaireInput,
  QuestionnaireItem,
  QuestionnaireNext,
  QuestionnairePrevious,
  QuestionnaireProgress,
  QuestionnaireSkip,
  QuestionnaireSubmit,
  QuestionnaireTitle,
}
