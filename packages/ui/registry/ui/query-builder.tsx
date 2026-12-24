'use client'

import { CircleAlertIcon, CopyIcon, ListFilterIcon, PlusIcon, XIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { dateKey } from '@/components/ui/calendar'
import { DatePicker } from '@/components/ui/date-picker'
import { Input } from '@/components/ui/input'
import { MultiSelect } from '@/components/ui/multi-select'
import { NumberField } from '@/components/ui/number-field'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { useLabels, useLocale } from '@/lib/labels'
import { cn } from '@/lib/utils'

export type QueryFieldType = 'text' | 'number' | 'date' | 'select' | 'multi-select' | 'boolean'

export interface QueryField {
  /** Key of the value in each row, and the rule's `field`. */
  id: string
  /** Name shown in the field menu, the chips and the sentence. */
  label: string
  /** Decides the operators and the value editor. */
  type: QueryFieldType
  /** The choices of a `select` or `multi-select` field. */
  options?: { value: string; label: string }[]
}

export type QueryOperator =
  | 'contains'
  | 'is'
  | 'isNot'
  | 'startsWith'
  | 'eq'
  | 'neq'
  | 'lt'
  | 'gt'
  | 'between'
  | 'before'
  | 'after'
  | 'withinLast'
  | 'anyOf'
  | 'noneOf'
  | 'isEmpty'
  | 'isNotEmpty'

/**
 * One condition. `value` depends on the operator: a string for text and `is`, a number, a
 * `[min, max]` pair for `between`, a `YYYY-MM-DD` day for `before` and `after`, a count of days
 * for `withinLast`, a list of option values for `anyOf` and `noneOf`, a boolean for a boolean
 * field, and nothing for `isEmpty` and `isNotEmpty`.
 */
export interface QueryRule {
  id: string
  field: string
  operator: QueryOperator
  value?: unknown
}

/** Rules and groups joined by one combinator. The whole query is a group. */
export interface QueryGroup {
  id: string
  combinator: 'and' | 'or'
  rules: (QueryRule | QueryGroup)[]
}

export interface QueryBuilderLabels {
  /** Before the first rule of a group. */
  where: string
  and: string
  or: string
  contains: string
  is: string
  isNot: string
  startsWith: string
  eq: string
  neq: string
  lt: string
  gt: string
  between: string
  before: string
  after: string
  withinLast: string
  anyOf: string
  noneOf: string
  isEmpty: string
  isNotEmpty: string
  /** A `withinLast` value as read in a chip or the sentence. */
  days: (count: number) => string
  /** A boolean field that is on. */
  checked: string
  /** A boolean field that is off. */
  unchecked: string
  /** Name of the field menu. */
  field: string
  /** Name of the operator menu. */
  operator: string
  /** Name and placeholder of the value editor. */
  value: string
  /** Names of the two numbers of `between`. */
  min: string
  max: string
  /** Name of the and/or menu. */
  combinator: string
  addRule: string
  addGroup: string
  duplicateRule: string
  removeRule: string
  duplicateGroup: string
  removeGroup: string
  /** Name of a nested group. */
  group: string
  /** Next to a rule that is missing a value, so it does not filter. */
  incomplete: string
  /** In a group with no rules. */
  empty: string
  /** The add button of the chips bar. */
  filter: string
  /** Removes every chip. */
  clear: string
  /** Name of a chip's remove button, from the chip's text. */
  removeFilter: (text: string) => string
}

export const defaultQueryBuilderLabels: QueryBuilderLabels = {
  where: 'Where',
  and: 'and',
  or: 'or',
  contains: 'contains',
  is: 'is',
  isNot: 'is not',
  startsWith: 'starts with',
  eq: '=',
  neq: '≠',
  lt: '<',
  gt: '>',
  between: 'is between',
  before: 'is before',
  after: 'is after',
  withinLast: 'is within the last',
  anyOf: 'is any of',
  noneOf: 'is none of',
  isEmpty: 'is empty',
  isNotEmpty: 'is not empty',
  days: (count) => `${count} ${count === 1 ? 'day' : 'days'}`,
  checked: 'checked',
  unchecked: 'unchecked',
  field: 'Field',
  operator: 'Operator',
  value: 'Value',
  min: 'From',
  max: 'To',
  combinator: 'Match',
  addRule: 'Add filter',
  addGroup: 'Add filter group',
  duplicateRule: 'Duplicate filter',
  removeRule: 'Remove filter',
  duplicateGroup: 'Duplicate group',
  removeGroup: 'Remove group',
  group: 'Filter group',
  incomplete: 'Incomplete, not applied',
  empty: 'No filters yet.',
  filter: 'Filter',
  clear: 'Clear',
  removeFilter: (text) => `Remove filter: ${text}`,
}

/** The operators each type offers, in menu order. The first is picked for a new rule. */
const OPERATORS: Record<QueryFieldType, QueryOperator[]> = {
  text: ['contains', 'is', 'isNot', 'startsWith', 'isEmpty', 'isNotEmpty'],
  number: ['eq', 'neq', 'lt', 'gt', 'between', 'isEmpty', 'isNotEmpty'],
  date: ['before', 'after', 'withinLast', 'isEmpty', 'isNotEmpty'],
  select: ['is', 'isNot', 'anyOf', 'noneOf', 'isEmpty', 'isNotEmpty'],
  'multi-select': ['anyOf', 'noneOf', 'isEmpty', 'isNotEmpty'],
  boolean: ['is'],
}

type Kind = 'none' | 'text' | 'number' | 'range' | 'date' | 'days' | 'option' | 'list' | 'bool'

/** The shape of the value a rule needs, which also picks its editor. */
function kindOf(type: QueryFieldType, operator: QueryOperator): Kind {
  if (operator === 'isEmpty' || operator === 'isNotEmpty') return 'none'
  if (type === 'boolean') return 'bool'
  if (type === 'text') return 'text'
  if (operator === 'between') return 'range'
  if (type === 'number') return 'number'
  if (operator === 'withinLast') return 'days'
  if (type === 'date') return 'date'
  if (operator === 'anyOf' || operator === 'noneOf') return 'list'
  return 'option'
}

const DAY = /^\d{4}-\d{2}-\d{2}$/
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isGroup = (node: QueryRule | QueryGroup): node is QueryGroup => 'rules' in node
const isMissing = (v: unknown) =>
  v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0)
const asKeys = (v: unknown) => (Array.isArray(v) ? v.map(String) : isMissing(v) ? [] : [String(v)])

/** A rule counts only when its field exists, the operator suits it and the value is filled in. */
function isComplete(rule: QueryRule, field: QueryField | undefined): field is QueryField {
  if (!field || !OPERATORS[field.type].includes(rule.operator)) return false
  const v = rule.value
  switch (kindOf(field.type, rule.operator)) {
    case 'none':
      return true
    case 'text':
    case 'option':
      return typeof v === 'string' && v.trim() !== ''
    case 'number':
      return isNumber(v)
    case 'days':
      return isNumber(v) && v >= 0
    case 'range':
      return Array.isArray(v) && v.length === 2 && v.every(isNumber)
    case 'date':
      return typeof v === 'string' && DAY.test(v)
    case 'list':
      return Array.isArray(v) && v.length > 0
    case 'bool':
      return typeof v === 'boolean'
  }
}

/** The local day of a Date, timestamp or date string. A bare `YYYY-MM-DD` is taken as written. */
function dayOf(v: unknown): string | null {
  if (typeof v === 'string' && DAY.test(v)) return v
  if (!(v instanceof Date || typeof v === 'string' || typeof v === 'number') || v === '')
    return null
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? null : dateKey(d)
}

const parseDay = (key: string) => {
  const [y = 0, m = 1, d = 1] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function matches(rule: QueryRule, field: QueryField, row: object, today: Date): boolean {
  const raw = (row as Record<string, unknown>)[field.id]
  const v = rule.value
  const op = rule.operator
  if (op === 'isEmpty') return isMissing(raw)
  if (op === 'isNotEmpty') return !isMissing(raw)
  switch (field.type) {
    case 'boolean':
      return Boolean(raw) === v
    case 'text': {
      const text = isMissing(raw) ? '' : String(raw).toLowerCase()
      const q = String(v).trim().toLowerCase()
      if (op === 'contains') return text.includes(q)
      if (op === 'startsWith') return text.startsWith(q)
      return (text === q) === (op === 'is')
    }
    case 'number': {
      const n = typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : raw
      // A row with no number only passes "≠", the way "is not" lets empty rows through.
      if (!isNumber(n)) return op === 'neq'
      if (op === 'between') {
        const [a, b] = v as [number, number]
        return n >= Math.min(a, b) && n <= Math.max(a, b)
      }
      const x = v as number
      return op === 'eq' ? n === x : op === 'neq' ? n !== x : op === 'lt' ? n < x : n > x
    }
    case 'date': {
      const day = dayOf(raw)
      if (!day) return false
      if (op === 'before') return day < (v as string)
      if (op === 'after') return day > (v as string)
      const from = new Date(today)
      from.setDate(from.getDate() - (v as number))
      return day >= dateKey(from) && day <= dateKey(today)
    }
    default: {
      const keys = asKeys(raw)
      if (op === 'is') return keys.includes(v as string)
      if (op === 'isNot') return !keys.includes(v as string)
      const hit = keys.some((k) => (v as string[]).includes(k))
      return op === 'anyOf' ? hit : !hit
    }
  }
}

/**
 * A filter function for plain objects, reading each rule's field as `row[field.id]`. Incomplete
 * rules and empty groups are skipped; a query with nothing complete lets every row through.
 * Text matching ignores case. "Is not", "≠" and "is none of" pass rows with no value.
 */
function toPredicate<T extends object>(
  value: QueryGroup,
  fields: QueryField[],
): (row: T) => boolean {
  const byId = new Map(fields.map((f) => [f.id, f]))
  const today = new Date()
  const build = (group: QueryGroup): ((row: T) => boolean) | null => {
    const tests = group.rules.flatMap((node) => {
      if (isGroup(node)) {
        const test = build(node)
        return test ? [test] : []
      }
      const field = byId.get(node.field)
      return isComplete(node, field) ? [(row: T) => matches(node, field, row, today)] : []
    })
    if (tests.length === 0) return null
    return group.combinator === 'or'
      ? (row) => tests.some((t) => t(row))
      : (row) => tests.every((t) => t(row))
  }
  return build(value) ?? (() => true)
}

/** A rule as three pieces of text: the field, the operator and the value. */
function ruleParts(
  rule: QueryRule,
  field: QueryField,
  labels: QueryBuilderLabels,
  formatDay: (key: string) => string,
): [string, string, string] {
  const v = rule.value
  const option = (key: unknown) => field.options?.find((o) => o.value === key)?.label ?? String(key)
  let text = ''
  switch (kindOf(field.type, rule.operator)) {
    case 'text':
      text = `"${v}"`
      break
    case 'number':
      text = String(v)
      break
    case 'range':
      text = (v as number[]).join(` ${labels.and} `)
      break
    case 'date':
      text = formatDay(v as string)
      break
    case 'days':
      text = labels.days(v as number)
      break
    case 'option':
      text = option(v)
      break
    case 'list':
      text = (v as unknown[]).map(option).join(', ')
      break
    case 'bool':
      text = v ? labels.checked : labels.unchecked
      break
  }
  return [field.label, labels[rule.operator], text]
}

function groupText(
  group: QueryGroup,
  byId: Map<string, QueryField>,
  labels: QueryBuilderLabels,
  formatDay: (key: string) => string,
  nested = false,
): string {
  const parts = group.rules.flatMap((node) => {
    if (isGroup(node)) {
      const text = groupText(node, byId, labels, formatDay, true)
      return text ? [text] : []
    }
    const field = byId.get(node.field)
    return isComplete(node, field)
      ? [ruleParts(node, field, labels, formatDay).filter(Boolean).join(' ')]
      : []
  })
  const joined = parts.join(` ${labels[group.combinator]} `)
  return nested && parts.length > 1 ? `(${joined})` : joined
}

/**
 * The query as a sentence, like `Status is any of Todo, Doing and (Points > 3 or Owner is empty)`.
 * Incomplete rules are left out, as the predicate skips them. Pass `labels` for another language.
 */
function toText(
  value: QueryGroup,
  fields: QueryField[],
  labels: QueryBuilderLabels = defaultQueryBuilderLabels,
): string {
  return groupText(value, new Map(fields.map((f) => [f.id, f])), labels, (key) => key)
}

const newId = () => Math.random().toString(36).slice(2, 10)

/** A copy with fresh ids, for duplicating. */
const cloneNode = <N extends QueryRule | QueryGroup>(node: N): N =>
  isGroup(node)
    ? { ...node, id: newId(), rules: node.rules.map(cloneNode) }
    : { ...node, id: newId() }

function newRule(field: QueryField): QueryRule {
  return {
    id: newId(),
    field: field.id,
    operator: OPERATORS[field.type][0] as QueryOperator,
    value: field.type === 'boolean' ? true : undefined,
  }
}

interface Shared {
  fields: QueryField[]
  byId: Map<string, QueryField>
  labels: QueryBuilderLabels
  formatDay: (key: string) => string
  maxDepth: number
}

export interface QueryBuilderProps
  extends Omit<React.ComponentProps<'div'>, 'defaultValue' | 'onChange'> {
  /** What rules can filter on. */
  fields: QueryField[]
  /** The query, to control it. */
  value?: QueryGroup
  /** The query on the first render, when uncontrolled. */
  defaultValue?: QueryGroup
  /** Called with the whole new query on every edit. */
  onValueChange?: (value: QueryGroup) => void
  /**
   * `panel` edits every rule and group in place; `chips` is a compact bar where each top level
   * rule or group is a chip that opens a popover to edit it. Default `panel`.
   */
  layout?: 'panel' | 'chips'
  /** How many levels of groups can sit inside the top one. 0 turns groups off. Default 2. */
  maxDepth?: number
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<QueryBuilderLabels>
}

const EMPTY: QueryGroup = { id: 'root', combinator: 'and', rules: [] }

/**
 * A visual filter builder. Each rule is a field, an operator that suits the field's type and a
 * value editor that matches it; rules join with and/or in groups that can nest. The value is a
 * plain JSON tree; `toPredicate` turns it into a row filter and `toText` into a sentence.
 */
function QueryBuilder({
  fields,
  value: valueProp,
  defaultValue,
  onValueChange,
  layout = 'panel',
  maxDepth = 2,
  labels: labelsProp,
  className,
  ...props
}: QueryBuilderProps) {
  const labels = useLabels('query-builder', defaultQueryBuilderLabels, labelsProp)
  const locale = useLocale()
  const [inner, setInner] = React.useState(defaultValue ?? EMPTY)
  const value = valueProp ?? inner
  const commit = (next: QueryGroup) => {
    if (valueProp === undefined) setInner(next)
    onValueChange?.(next)
  }
  const shared = React.useMemo<Shared>(() => {
    const fmt = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' })
    return {
      fields,
      byId: new Map(fields.map((f) => [f.id, f])),
      labels,
      formatDay: (key) => fmt.format(parseDay(key)),
      maxDepth,
    }
  }, [fields, labels, locale, maxDepth])

  return (
    <div
      data-slot="query-builder"
      data-layout={layout}
      className={cn('text-sm', className)}
      {...props}
    >
      {layout === 'chips' ? (
        <ChipsBar group={value} onChange={commit} shared={shared} />
      ) : (
        <GroupEditor group={value} onChange={commit} shared={shared} depth={0} />
      )}
    </div>
  )
}

function CombinatorSelect({
  group,
  onChange,
  labels,
}: {
  group: QueryGroup
  onChange: (group: QueryGroup) => void
  labels: QueryBuilderLabels
}) {
  return (
    <Select
      value={group.combinator}
      onValueChange={(c) => onChange({ ...group, combinator: c as 'and' | 'or' })}
    >
      <SelectTrigger aria-label={labels.combinator} data-slot="query-builder-combinator">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="and">{labels.and}</SelectItem>
        <SelectItem value="or">{labels.or}</SelectItem>
      </SelectContent>
    </Select>
  )
}

/** The word in front of each row: "Where", then the and/or menu, then the chosen word again. */
function Joiner({
  index,
  group,
  onChange,
  labels,
}: {
  index: number
  group: QueryGroup
  onChange: (group: QueryGroup) => void
  labels: QueryBuilderLabels
}) {
  if (index === 1) return <CombinatorSelect group={group} onChange={onChange} labels={labels} />
  return (
    <span className="px-3 text-muted-foreground">
      {index === 0 ? labels.where : labels[group.combinator]}
    </span>
  )
}

const iconButton = 'size-9 pointer-coarse:size-11 text-muted-foreground'

function GroupEditor({
  group,
  onChange,
  shared,
  depth,
}: {
  group: QueryGroup
  onChange: (group: QueryGroup) => void
  shared: Shared
  depth: number
}) {
  const { fields, labels, maxDepth } = shared
  const addRef = React.useRef<HTMLButtonElement>(null)
  // The rule just added, whose field menu takes focus once it mounts.
  const focusId = React.useRef<string | null>(null)
  const first = fields[0]

  const setRules = (rules: QueryGroup['rules']) => onChange({ ...group, rules })
  const replace = (i: number, node: QueryRule | QueryGroup) =>
    setRules(group.rules.map((n, j) => (j === i ? node : n)))
  const remove = (i: number) => {
    setRules(group.rules.filter((_, j) => j !== i))
    addRef.current?.focus()
  }
  const duplicate = (i: number) => {
    const node = group.rules[i]
    if (node)
      setRules([...group.rules.slice(0, i + 1), cloneNode(node), ...group.rules.slice(i + 1)])
  }
  const add = (node: QueryRule | QueryGroup) => {
    const rule = isGroup(node) ? node.rules[0] : node
    focusId.current = rule?.id ?? null
    setRules([...group.rules, node])
  }

  return (
    <fieldset
      data-slot="query-builder-group"
      className={cn(
        // Each group is its own container, so a nested group lays its rows out by its own width.
        '@container flex min-w-0 flex-col gap-2',
        depth > 0 && 'rounded-lg border bg-muted/40 p-3',
      )}
    >
      {depth > 0 && <legend className="sr-only">{labels.group}</legend>}
      {group.rules.length === 0 && <p className="text-muted-foreground">{labels.empty}</p>}
      {group.rules.map((node, i) => (
        <div
          key={node.id}
          data-slot="query-builder-row"
          // Narrow: the joiner and the actions share the top line and the rule takes the full width
          // under them. From 28rem they sit on one line, the rule in the middle.
          className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 @md:grid-cols-[5rem_minmax(0,1fr)_auto]"
        >
          <div className="col-start-1 row-start-1 flex h-9 w-20 items-center pointer-coarse:h-11 [&>button]:w-full">
            <Joiner index={i} group={group} onChange={onChange} labels={labels} />
          </div>
          <div className="col-span-2 row-start-2 min-w-0 @md:col-span-1 @md:col-start-2 @md:row-start-1">
            {isGroup(node) ? (
              <GroupEditor
                group={node}
                onChange={(g) => replace(i, g)}
                shared={shared}
                depth={depth + 1}
              />
            ) : (
              <RuleEditor
                rule={node}
                onChange={(r) => replace(i, r)}
                shared={shared}
                fieldRef={(el) => {
                  if (el && focusId.current === node.id) {
                    focusId.current = null
                    el.focus()
                  }
                }}
              />
            )}
          </div>
          <div className="col-start-2 row-start-1 flex justify-self-end @md:col-start-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={iconButton}
              aria-label={isGroup(node) ? labels.duplicateGroup : labels.duplicateRule}
              onClick={() => duplicate(i)}
            >
              <CopyIcon aria-hidden />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={iconButton}
              aria-label={isGroup(node) ? labels.removeGroup : labels.removeRule}
              onClick={() => remove(i)}
            >
              <XIcon aria-hidden />
            </Button>
          </div>
        </div>
      ))}
      <div className="flex flex-wrap gap-1">
        <Button
          ref={addRef}
          type="button"
          variant="ghost"
          size="sm"
          disabled={!first}
          onClick={() => first && add(newRule(first))}
        >
          <PlusIcon aria-hidden />
          {labels.addRule}
        </Button>
        {depth < maxDepth && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={!first}
            onClick={() =>
              first && add({ id: newId(), combinator: 'and', rules: [newRule(first)] })
            }
          >
            <PlusIcon aria-hidden />
            {labels.addGroup}
          </Button>
        )}
      </div>
    </fieldset>
  )
}

function RuleEditor({
  rule,
  onChange,
  shared,
  fieldRef,
  stacked,
}: {
  rule: QueryRule
  onChange: (rule: QueryRule) => void
  shared: Shared
  fieldRef?: React.Ref<HTMLButtonElement>
  /** One control per line, for the chip popover. */
  stacked?: boolean
}) {
  const { fields, byId, labels } = shared
  const field = byId.get(rule.field)
  const complete = isComplete(rule, field)

  return (
    <div
      data-slot="query-builder-rule"
      data-incomplete={complete ? undefined : ''}
      className={cn(
        'flex min-w-0 gap-2',
        stacked ? 'flex-col items-stretch [&>*]:w-full' : 'flex-wrap items-center [&>*]:max-w-full',
      )}
    >
      <Select
        value={field ? rule.field : ''}
        onValueChange={(id) => {
          const next = byId.get(id)
          if (next) onChange({ ...newRule(next), id: rule.id })
        }}
      >
        <SelectTrigger ref={fieldRef} aria-label={labels.field}>
          <SelectValue placeholder={labels.field} />
        </SelectTrigger>
        <SelectContent>
          {fields.map((f) => (
            <SelectItem key={f.id} value={f.id}>
              {f.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {field && (
        <Select
          value={OPERATORS[field.type].includes(rule.operator) ? rule.operator : ''}
          onValueChange={(op) => {
            const operator = op as QueryOperator
            // Keep the value while its shape still fits, so "is" to "is not" keeps the text.
            const same = kindOf(field.type, operator) === kindOf(field.type, rule.operator)
            onChange({
              ...rule,
              operator,
              value: same ? rule.value : field.type === 'boolean' ? true : undefined,
            })
          }}
        >
          <SelectTrigger aria-label={labels.operator}>
            <SelectValue placeholder={labels.operator} />
          </SelectTrigger>
          <SelectContent>
            {OPERATORS[field.type].map((op) => (
              <SelectItem key={op} value={op}>
                {labels[op]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      {field && OPERATORS[field.type].includes(rule.operator) && (
        <ValueEditor
          rule={rule}
          field={field}
          labels={labels}
          onChange={(value) => onChange({ ...rule, value })}
        />
      )}
      {!complete && (
        <span
          data-slot="query-builder-incomplete"
          title={labels.incomplete}
          className="flex h-9 items-center text-muted-foreground"
        >
          <CircleAlertIcon aria-hidden className="size-4" />
          <span className="sr-only">{labels.incomplete}</span>
        </span>
      )}
    </div>
  )
}

function ValueEditor({
  rule,
  field,
  labels,
  onChange,
}: {
  rule: QueryRule
  field: QueryField
  labels: QueryBuilderLabels
  onChange: (value: unknown) => void
}) {
  const v = rule.value
  switch (kindOf(field.type, rule.operator)) {
    case 'none':
      return null
    case 'text':
      return (
        <Input
          aria-label={labels.value}
          placeholder={labels.value}
          value={typeof v === 'string' ? v : ''}
          onChange={(e) => onChange(e.target.value)}
          className="w-44"
        />
      )
    case 'number':
    case 'days':
      return (
        <NumberField
          aria-label={labels.value}
          value={isNumber(v) ? v : null}
          onValueChange={(n) => onChange(n ?? undefined)}
          min={rule.operator === 'withinLast' ? 0 : undefined}
          formatOptions={
            rule.operator === 'withinLast'
              ? { style: 'unit', unit: 'day', unitDisplay: 'long' }
              : undefined
          }
          className="w-36"
        />
      )
    case 'range': {
      const [a = null, b = null] = Array.isArray(v) ? (v as (number | null)[]) : []
      return (
        <span className="flex flex-wrap items-center gap-2">
          <NumberField
            aria-label={labels.min}
            value={a}
            onValueChange={(n) => onChange([n, b])}
            className="w-32"
          />
          <span className="text-muted-foreground">{labels.and}</span>
          <NumberField
            aria-label={labels.max}
            value={b}
            onValueChange={(n) => onChange([a, n])}
            className="w-32"
          />
        </span>
      )
    }
    case 'date':
      return (
        <DatePicker
          aria-label={labels.value}
          value={typeof v === 'string' && DAY.test(v) ? parseDay(v) : null}
          onValueChange={(d) => onChange(d ? dateKey(d) : undefined)}
          className="w-44"
        />
      )
    case 'option':
      return (
        <Select value={typeof v === 'string' ? v : ''} onValueChange={onChange}>
          <SelectTrigger aria-label={labels.value}>
            <SelectValue placeholder={labels.value} />
          </SelectTrigger>
          <SelectContent>
            {(field.options ?? []).map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )
    case 'list':
      return (
        <MultiSelect
          aria-label={labels.value}
          placeholder={labels.value}
          options={field.options ?? []}
          value={Array.isArray(v) ? (v as string[]) : []}
          onValueChange={onChange}
          maxShown={2}
          className="w-56"
        />
      )
    case 'bool':
      return (
        <span className="flex h-9 items-center gap-2">
          <Switch aria-label={field.label} checked={v === true} onCheckedChange={onChange} />
          <span aria-hidden>{v === true ? labels.checked : labels.unchecked}</span>
        </span>
      )
  }
}

const chipButton =
  'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50'

function ChipsBar({
  group,
  onChange,
  shared,
}: {
  group: QueryGroup
  onChange: (group: QueryGroup) => void
  shared: Shared
}) {
  const { fields, byId, labels, formatDay, maxDepth } = shared
  const [openId, setOpenId] = React.useState<string | null>(null)
  const addRef = React.useRef<HTMLButtonElement>(null)
  const first = fields[0]
  const setRules = (rules: QueryGroup['rules']) => onChange({ ...group, rules })

  return (
    <div data-slot="query-builder-chips" className="flex flex-wrap items-center gap-2">
      {group.rules.map((node, i) => {
        let parts: string[]
        let complete = true
        if (isGroup(node)) {
          parts = [groupText(node, byId, labels, formatDay, true) || labels.group]
        } else {
          const field = byId.get(node.field)
          complete = isComplete(node, field)
          parts = complete
            ? ruleParts(node, field as QueryField, labels, formatDay)
            : [field?.label ?? node.field, `${labels[node.operator]}…`]
        }
        const text = parts.filter(Boolean).join(' ')
        return (
          <React.Fragment key={node.id}>
            {i > 0 && <Joiner index={i} group={group} onChange={onChange} labels={labels} />}
            <span
              data-slot="query-builder-chip"
              data-incomplete={complete ? undefined : ''}
              className="inline-flex h-9 max-w-full items-stretch overflow-hidden rounded-lg border bg-background shadow-xs data-[incomplete]:border-dashed"
            >
              <Popover
                open={openId === node.id}
                onOpenChange={(open) => setOpenId(open ? node.id : null)}
              >
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    title={text}
                    className={cn(chipButton, 'flex min-w-0 items-center gap-1 px-2.5')}
                  >
                    {parts.map((part, j) => (
                      <span
                        // biome-ignore lint/suspicious/noArrayIndexKey: the parts are positional
                        key={j}
                        className={cn(
                          'truncate',
                          j === 0 && 'font-medium',
                          j === 1 && 'shrink-0 text-muted-foreground',
                          j === 2 && 'max-w-48',
                        )}
                      >
                        {part}
                      </span>
                    ))}
                    {!complete && <span className="sr-only">, {labels.incomplete}</span>}
                  </button>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  className="w-auto min-w-72 max-w-[calc(100vw-2rem)] p-3"
                >
                  {isGroup(node) ? (
                    <GroupEditor
                      group={node}
                      onChange={(g) => setRules(group.rules.map((n) => (n === node ? g : n)))}
                      shared={{ ...shared, maxDepth: maxDepth - 1 }}
                      depth={0}
                    />
                  ) : (
                    <RuleEditor
                      rule={node}
                      onChange={(r) => setRules(group.rules.map((n) => (n === node ? r : n)))}
                      shared={shared}
                      stacked
                    />
                  )}
                </PopoverContent>
              </Popover>
              <button
                type="button"
                aria-label={labels.removeFilter(text)}
                onClick={() => {
                  setRules(group.rules.filter((n) => n !== node))
                  addRef.current?.focus()
                }}
                className={cn(
                  chipButton,
                  'flex w-8 shrink-0 items-center justify-center border-l text-muted-foreground [&_svg]:size-3.5',
                )}
              >
                <XIcon aria-hidden />
              </button>
            </span>
          </React.Fragment>
        )
      })}
      <Button
        ref={addRef}
        type="button"
        variant="outline"
        className="border-dashed"
        disabled={!first}
        onClick={() => {
          if (!first) return
          const rule = newRule(first)
          setRules([...group.rules, rule])
          setOpenId(rule.id)
        }}
      >
        <ListFilterIcon aria-hidden />
        {labels.filter}
      </Button>
      {group.rules.length > 0 && (
        <Button type="button" variant="ghost" onClick={() => setRules([])}>
          {labels.clear}
        </Button>
      )}
    </div>
  )
}

export { QueryBuilder, toPredicate, toText }
