'use client'

import * as React from 'react'
import { Input } from '@/components/ui/input'
import { NumberField } from '@/components/ui/number-field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { parseTime, TimePicker } from '@/components/ui/time-picker'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { useLabels, useLocale } from '@/lib/labels'
import { cn } from '@/lib/utils'

/* -------------------------------------------------------------------------------------------------
 * Cron. Five fields: minute, hour, day of month, month, day of week. Each takes `*`, numbers,
 * ranges `a-b`, steps `*\/n` or `a-b/n`, and lists with commas. Months and days also take
 * their English short names, JAN or MON.
 * -----------------------------------------------------------------------------------------------*/

export interface CronField {
  /** Every value the field matches, sorted. Day of week 7 is folded into 0, Sunday. */
  values: number[]
  /** The field starts with `*`. Cron only ORs day of month and day of week when neither does. */
  star: boolean
}

export interface CronFields {
  minute: CronField
  hour: CronField
  dayOfMonth: CronField
  month: CronField
  dayOfWeek: CronField
}

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']

const SPECS = [
  { min: 0, max: 59 },
  { min: 0, max: 23 },
  { min: 1, max: 31 },
  { min: 1, max: 12, names: MONTHS },
  { min: 0, max: 7, names: DAYS },
] as const

function parseField(raw: string, spec: (typeof SPECS)[number]): CronField | null {
  const names: readonly string[] | undefined = 'names' in spec ? spec.names : undefined
  const toNumber = (s: string) => {
    if (/^\d+$/.test(s)) return Number(s)
    const i = names?.indexOf(s.toUpperCase()) ?? -1
    return i < 0 ? null : i + spec.min
  }
  const values = new Set<number>()
  for (const part of raw.split(',')) {
    const m = part.match(/^(\*|\w+)(?:-(\w+))?(?:\/(\d+))?$/)
    if (!m) return null
    const [, from = '', to, every] = m
    if (from === '*' && to) return null
    const step = every === undefined ? 1 : Number(every)
    const lo = from === '*' ? spec.min : toNumber(from)
    // `5/15` runs from 5 to the top of the field, the way cron reads it.
    const hi = to ? toNumber(to) : from === '*' || every ? spec.max : lo
    if (lo === null || hi === null || step < 1 || lo < spec.min || hi > spec.max || lo > hi)
      return null
    for (let v = lo; v <= hi; v += step) values.add(names === DAYS ? v % 7 : v)
  }
  return { values: [...values].sort((a, b) => a - b), star: raw.startsWith('*') }
}

/** The five fields of a cron expression, or null when it is not one. */
export function parseCron(expression: string): CronFields | null {
  const raw = expression.trim().split(/\s+/)
  if (raw.length !== 5) return null
  const [minute, hour, dayOfMonth, month, dayOfWeek] = SPECS.map((spec, i) =>
    parseField(raw[i] ?? '', spec),
  )
  if (!minute || !hour || !dayOfMonth || !month || !dayOfWeek) return null
  return { minute, hour, dayOfMonth, month, dayOfWeek }
}

function dayMatches(f: CronFields, date: Date) {
  const dom = f.dayOfMonth.values.includes(date.getDate())
  const dow = f.dayOfWeek.values.includes(date.getDay())
  return f.dayOfMonth.star || f.dayOfWeek.star ? dom && dow : dom || dow
}

/**
 * The next `count` times the expression runs after `from`, in local time. Fewer, or none,
 * when it runs rarer than that in the next 30 years, like `0 0 30 2 *` (February 30th).
 */
export function nextRuns(expression: string, from: Date = new Date(), count = 3): Date[] {
  const f = parseCron(expression)
  if (!f) return []
  const out: Date[] = []
  const d = new Date(from)
  d.setSeconds(0, 0)
  d.setMinutes(d.getMinutes() + 1)
  const lastYear = from.getFullYear() + 30
  // Skip whole months, days and hours that cannot match before trying single minutes.
  while (out.length < count && d.getFullYear() <= lastYear) {
    if (!f.month.values.includes(d.getMonth() + 1)) {
      d.setMonth(d.getMonth() + 1, 1)
      d.setHours(0, 0)
    } else if (!dayMatches(f, d)) {
      d.setDate(d.getDate() + 1)
      d.setHours(0, 0)
    } else if (!f.hour.values.includes(d.getHours())) {
      d.setHours(d.getHours() + 1, 0)
    } else if (!f.minute.values.includes(d.getMinutes())) {
      d.setMinutes(d.getMinutes() + 1)
    } else {
      out.push(new Date(d))
      d.setMinutes(d.getMinutes() + 1)
    }
  }
  return out
}

/* -------------------------------------------------------------------------------------------------
 * Schedules: the shapes the pickers build.
 * -----------------------------------------------------------------------------------------------*/

export type CronFrequency = 'minute' | 'hour' | 'day' | 'week' | 'month' | 'custom'

export interface CronSchedule {
  frequency: CronFrequency
  minute: number
  hour: number
  /** 0 is Sunday. */
  weekdays: number[]
  dayOfMonth: number
}

/**
 * Which picker shape an expression has, with its minute, hour, weekdays and day of month.
 * Anything the pickers cannot build is `custom`. Null when the expression is not valid.
 */
export function toSchedule(expression: string): CronSchedule | null {
  const f = parseCron(expression)
  if (!f) return null
  const [mi = '', ho = '', dom = '', mon = '', dow = ''] = expression.trim().split(/\s+/)
  const single = (s: string) => /^\d+$/.test(s)
  let frequency: CronFrequency = 'custom'
  if (dom === '*' && mon === '*' && dow === '*') {
    if (mi === '*' && ho === '*') frequency = 'minute'
    else if (single(mi) && ho === '*') frequency = 'hour'
    else if (single(mi) && single(ho)) frequency = 'day'
  } else if (single(mi) && single(ho) && mon === '*') {
    if (dom === '*') frequency = 'week'
    else if (single(dom) && dow === '*') frequency = 'month'
  }
  const one = ({ values: [v, ...rest] }: CronField, fallback: number) =>
    v !== undefined && !rest.length ? v : fallback
  return {
    frequency,
    minute: one(f.minute, 0),
    hour: one(f.hour, 9),
    weekdays: dow === '*' ? [1] : f.dayOfWeek.values,
    dayOfMonth: one(f.dayOfMonth, 1),
  }
}

/** The cron expression for a schedule. A custom one has none of its own and comes back empty. */
export function toCron(s: CronSchedule): string {
  switch (s.frequency) {
    case 'minute':
      return '* * * * *'
    case 'hour':
      return `${s.minute} * * * *`
    case 'day':
      return `${s.minute} ${s.hour} * * *`
    case 'week':
      return `${s.minute} ${s.hour} * * ${s.weekdays.length ? s.weekdays.join(',') : '*'}`
    case 'month':
      return `${s.minute} ${s.hour} ${s.dayOfMonth} * *`
    default:
      return ''
  }
}

/* -------------------------------------------------------------------------------------------------
 * Describing
 * -----------------------------------------------------------------------------------------------*/

export interface CronInputLabels {
  frequency: string
  minutely: string
  hourly: string
  daily: string
  weekly: string
  monthly: string
  custom: string
  /** The minute past the hour, for hourly schedules. */
  minute: string
  time: string
  weekdays: string
  dayOfMonth: string
  expression: string
  /** Under the expression while it is not valid. */
  invalid: string
  nextRuns: string
  /** In place of the next runs when there are none. */
  never: string
  /* The sentences. Names, times and lists come in already in the locale's words. */
  everyMinute: string
  everyHourAt: (minute: number) => string
  everyDayAt: (time: string) => string
  everyWeekAt: (days: string, time: string) => string
  everyMonthAt: (day: number, time: string) => string
  /* Pieces of the sentence for a custom expression, joined with commas. */
  everyNMinutes: (n: number) => string
  atMinutes: (minutes: string) => string
  everyNHours: (n: number) => string
  duringHours: (hours: string) => string
  atTimes: (times: string) => string
  everyNDays: (n: number) => string
  onDays: (days: string) => string
  onWeekdays: (days: string) => string
  inMonths: (months: string) => string
}

export const defaultCronInputLabels: CronInputLabels = {
  frequency: 'Frequency',
  minutely: 'Every minute',
  hourly: 'Every hour',
  daily: 'Every day',
  weekly: 'Every week',
  monthly: 'Every month',
  custom: 'Custom',
  minute: 'Minute',
  time: 'Time',
  weekdays: 'Days of the week',
  dayOfMonth: 'Day of the month',
  expression: 'Cron expression',
  invalid: 'Five fields: minute, hour, day of month, month and day of week.',
  nextRuns: 'Next runs',
  never: 'It never runs.',
  everyMinute: 'every minute',
  everyHourAt: (minute: number) => `Every hour at minute ${minute}`,
  everyDayAt: (time: string) => `Every day at ${time}`,
  everyWeekAt: (days: string, time: string) => `Every ${days} at ${time}`,
  everyMonthAt: (day: number, time: string) => `Every month on day ${day} at ${time}`,
  everyNMinutes: (n: number) => `every ${n} minutes`,
  atMinutes: (minutes: string) => `at minute ${minutes}`,
  everyNHours: (n: number) => `every ${n} hours`,
  duringHours: (hours: string) => `during hours ${hours}`,
  atTimes: (times: string) => `at ${times}`,
  everyNDays: (n: number) => `every ${n} days`,
  onDays: (days: string) => `on day ${days} of the month`,
  onWeekdays: (days: string) => `on ${days}`,
  inMonths: (months: string) => `in ${months}`,
}

/** The gap between values like `*\/15` gives, or 0 when they are not evenly spaced from the start. */
function stepOf(values: number[], min: number, max: number) {
  const [first, second] = values
  if (first !== min || second === undefined) return 0
  const step = second - first
  const even = values.every((v, i) => v === min + i * step)
  return step > 1 && even && min + (values.length - 1) * step + step > max ? step : 0
}

function formatters(locale?: string) {
  const time = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' })
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'long' })
  const month = new Intl.DateTimeFormat(locale, { month: 'long' })
  const and = new Intl.ListFormat(locale, { type: 'conjunction' })
  return {
    time: (h: number, m: number) => time.format(new Date(2024, 0, 1, h, m)),
    // 7 January 2024 was a Sunday.
    weekday: (d: number) => weekday.format(new Date(2024, 0, 7 + d)),
    month: (m: number) => month.format(new Date(2024, m - 1, 1)),
    /** Runs of three or more collapse to "a–b", then the locale joins them: "1, 3–5 and 9". */
    list: (values: number[], name: (v: number) => string = String) => {
      const runs: [number, number][] = []
      for (const v of values) {
        const run = runs[runs.length - 1]
        if (run && run[1] === v - 1) run[1] = v
        else runs.push([v, v])
      }
      return and.format(
        runs.flatMap(([a, b]) =>
          b - a >= 2 ? [`${name(a)}–${name(b)}`] : b > a ? [name(a), name(b)] : [name(a)],
        ),
      )
    },
    join: (parts: string[]) => and.format(parts),
  }
}

/** A sentence for the expression in `labels`' words and `locale`'s names and times. Empty when invalid. */
export function describeCron(
  expression: string,
  labels: CronInputLabels = defaultCronInputLabels,
  locale?: string,
): string {
  const s = toSchedule(expression)
  const f = parseCron(expression)
  if (!s || !f) return ''
  const fmt = formatters(locale)
  const capital = (text: string) => text.charAt(0).toLocaleUpperCase(locale) + text.slice(1)
  const time = fmt.time(s.hour, s.minute)
  // Sunday last, the way people say it: "Monday and Sunday", not "Sunday and Monday".
  const week = (days: number[]) =>
    fmt.list(
      days.map((d) => (d + 6) % 7).sort((a, b) => a - b),
      (d) => fmt.weekday((d + 1) % 7),
    )

  switch (s.frequency) {
    case 'minute':
      return capital(labels.everyMinute)
    case 'hour':
      return labels.everyHourAt(s.minute)
    case 'day':
      return labels.everyDayAt(time)
    case 'week':
      return s.weekdays.length === 7
        ? labels.everyDayAt(time)
        : labels.everyWeekAt(week(s.weekdays), time)
    case 'month':
      return labels.everyMonthAt(s.dayOfMonth, time)
  }

  const parts: string[] = []
  const minutes = f.minute.values
  const hours = f.hour.values
  const [minute] = minutes
  if (minute !== undefined && minutes.length === 1 && hours.length <= 4) {
    parts.push(labels.atTimes(fmt.join(hours.map((h) => fmt.time(h, minute)))))
  } else {
    const step = stepOf(minutes, 0, 59)
    parts.push(
      minutes.length === 60
        ? labels.everyMinute
        : step
          ? labels.everyNMinutes(step)
          : labels.atMinutes(fmt.list(minutes)),
    )
    if (hours.length < 24) {
      const hourStep = stepOf(hours, 0, 23)
      parts.push(hourStep ? labels.everyNHours(hourStep) : labels.duringHours(fmt.list(hours)))
    }
  }
  const days = f.dayOfMonth.values
  if (days.length < 31) {
    const dayStep = stepOf(days, 1, 31)
    parts.push(dayStep ? labels.everyNDays(dayStep) : labels.onDays(fmt.list(days)))
  }
  if (f.dayOfWeek.values.length < 7) parts.push(labels.onWeekdays(week(f.dayOfWeek.values)))
  if (f.month.values.length < 12) parts.push(labels.inMonths(fmt.list(f.month.values, fmt.month)))
  return capital(parts.join(', '))
}

/* -------------------------------------------------------------------------------------------------
 * CronInput
 * -----------------------------------------------------------------------------------------------*/

export interface CronInputProps
  extends Omit<React.ComponentProps<'div'>, 'defaultValue' | 'onChange' | 'children'> {
  /** The cron expression. Controlled. */
  value?: string
  /** The starting expression when uncontrolled. Default every Monday at 09:00. */
  defaultValue?: string
  /** Called with each valid expression, from the pickers or typed. */
  onValueChange?: (value: string) => void
  /** BCP 47 locale for day names, times and lists. Default the browser's. */
  locale?: string
  disabled?: boolean
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<CronInputLabels>
}

// Monday first. Sunday is 0 in cron.
const WEEK = [1, 2, 3, 4, 5, 6, 0]
const FREQUENCIES = ['minute', 'hour', 'day', 'week', 'month', 'custom'] as const
const DAYS_OF_MONTH = Array.from({ length: 31 }, (_, i) => String(i + 1))
const pad = (n: number) => String(n).padStart(2, '0')

// The minute to count the next runs from, checked every 15 seconds. Null on the server, so the
// list is only drawn in the browser and never mismatches on hydration.
const subscribeMinute = (onChange: () => void) => {
  const id = setInterval(onChange, 15_000)
  return () => clearInterval(id)
}
const currentMinute = () => Math.floor(Date.now() / 60_000)
const noMinute = () => null

/**
 * Builds a cron schedule from plain pickers: pick how often, then the time, weekdays or day
 * of the month. The expression stays editable for anyone who knows cron, and a sentence and
 * the next three runs show what it means.
 */
function CronInput({
  value: valueProp,
  defaultValue = '0 9 * * 1',
  onValueChange,
  locale: localeProp,
  disabled,
  labels: labelsProp,
  className,
  ...props
}: CronInputProps) {
  const labels = useLabels('cron-input', defaultCronInputLabels, labelsProp)
  const locale = useLocale(localeProp)
  const id = React.useId()
  const controlled = valueProp !== undefined
  const [inner, setInner] = React.useState(defaultValue)
  const value = controlled ? valueProp : inner

  // What is in the expression field, which can be half typed and invalid for a while.
  const [text, setText] = React.useState(value)
  const [seen, setSeen] = React.useState(value)
  if (value !== seen) {
    setSeen(value)
    setText(value)
  }
  // Custom stays picked even when the expression typed there happens to fit a picker.
  const [custom, setCustom] = React.useState(false)

  const schedule = toSchedule(value)
  const s: CronSchedule = schedule ?? {
    frequency: 'custom',
    minute: 0,
    hour: 9,
    weekdays: [1],
    dayOfMonth: 1,
  }
  const frequency: CronFrequency = custom ? 'custom' : s.frequency
  const valid = parseCron(text) !== null

  const commit = (next: string) => {
    if (next === value) return
    setSeen(next)
    if (!controlled) setInner(next)
    onValueChange?.(next)
  }

  const update = (patch: Partial<CronSchedule>) => {
    const next = toCron({ ...s, ...patch })
    setText(next)
    commit(next)
  }

  const minute = React.useSyncExternalStore(subscribeMinute, currentMinute, noMinute)
  const runs = React.useMemo(
    () => (minute === null ? [] : nextRuns(value, new Date(minute * 60_000))),
    [value, minute],
  )
  const fmt = React.useMemo(() => {
    const weekday = new Intl.DateTimeFormat(locale, { weekday: 'long' })
    return {
      // The weekday matters most for a weekly schedule, so it leads.
      run: new Intl.DateTimeFormat(locale, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      weekday: (d: number) => weekday.format(new Date(2024, 0, 7 + d)),
      short: new Intl.DateTimeFormat(locale, { weekday: 'short' }),
    }
  }, [locale])

  const field = 'grid gap-1.5'
  const caption = 'text-muted-foreground text-xs'

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would bring its own box model
    <div
      role="group"
      data-slot="cron-input"
      data-disabled={disabled ? '' : undefined}
      className={cn('grid w-full max-w-md gap-4', className)}
      {...props}
    >
      <div className="flex flex-wrap items-end gap-3">
        <div className={field}>
          <span id={`${id}-frequency`} className={caption}>
            {labels.frequency}
          </span>
          <Select
            value={frequency}
            disabled={disabled}
            onValueChange={(f) => {
              setCustom(f === 'custom')
              if (f !== 'custom') update({ frequency: f as CronFrequency })
            }}
          >
            <SelectTrigger aria-labelledby={`${id}-frequency`} className="min-w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FREQUENCIES.map((f) => (
                <SelectItem key={f} value={f}>
                  {
                    {
                      minute: labels.minutely,
                      hour: labels.hourly,
                      day: labels.daily,
                      week: labels.weekly,
                      month: labels.monthly,
                      custom: labels.custom,
                    }[f]
                  }
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {frequency === 'hour' && (
          <div className={field}>
            <span id={`${id}-minute`} className={caption}>
              {labels.minute}
            </span>
            <NumberField
              aria-labelledby={`${id}-minute`}
              value={s.minute}
              min={0}
              max={59}
              disabled={disabled}
              onValueChange={(n) => n !== null && update({ minute: n })}
              className="w-32"
            />
          </div>
        )}

        {frequency === 'month' && (
          <div className={field}>
            <span id={`${id}-day`} className={caption}>
              {labels.dayOfMonth}
            </span>
            <Select
              value={String(s.dayOfMonth)}
              disabled={disabled}
              onValueChange={(d) => update({ dayOfMonth: Number(d) })}
            >
              <SelectTrigger aria-labelledby={`${id}-day`} className="min-w-20">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DAYS_OF_MONTH.map((d) => (
                  <SelectItem key={d} value={d}>
                    {d}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {(frequency === 'day' || frequency === 'week' || frequency === 'month') && (
          <div className={field}>
            <span id={`${id}-time`} className={caption}>
              {labels.time}
            </span>
            <TimePicker
              aria-labelledby={`${id}-time`}
              value={`${pad(s.hour)}:${pad(s.minute)}`}
              locale={locale}
              disabled={disabled}
              onValueChange={(t) => {
                const total = parseTime(t)
                if (total !== null)
                  update({ hour: Math.floor(total / 3600), minute: Math.floor(total / 60) % 60 })
              }}
            />
          </div>
        )}
      </div>

      {frequency === 'week' && (
        <div className={field}>
          <span id={`${id}-weekdays`} className={caption}>
            {labels.weekdays}
          </span>
          <ToggleGroup
            type="multiple"
            variant="outline"
            aria-labelledby={`${id}-weekdays`}
            disabled={disabled}
            value={s.weekdays.map(String)}
            // The last day cannot be turned off: a weekly schedule runs on at least one.
            onValueChange={(days) =>
              days.length && update({ weekdays: WEEK.filter((d) => days.includes(String(d))) })
            }
            className="w-full"
          >
            {WEEK.map((d) => (
              <ToggleGroupItem key={d} value={String(d)} aria-label={fmt.weekday(d)}>
                {fmt.short.format(new Date(2024, 0, 7 + d))}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      )}

      <div className={field}>
        <label htmlFor={`${id}-expression`} className={caption}>
          {labels.expression}
        </label>
        <Input
          id={`${id}-expression`}
          value={text}
          disabled={disabled}
          spellCheck={false}
          autoComplete="off"
          aria-invalid={!valid || undefined}
          aria-describedby={valid ? `${id}-sentence` : `${id}-error`}
          onChange={(e) => {
            const next = e.target.value
            setText(next)
            if (parseCron(next)) commit(next.trim().split(/\s+/).join(' '))
          }}
          className="font-mono"
        />
        {!valid && (
          <p id={`${id}-error`} data-slot="cron-input-error" className="text-destructive text-xs">
            {labels.invalid}
          </p>
        )}
      </div>

      <p
        id={`${id}-sentence`}
        data-slot="cron-input-sentence"
        aria-live="polite"
        className="font-medium text-sm"
      >
        {describeCron(value, labels, locale)}
      </p>

      {minute !== null && (
        <div className={field}>
          <span id={`${id}-runs`} className={caption}>
            {labels.nextRuns}
          </span>
          {runs.length ? (
            <ol aria-labelledby={`${id}-runs`} className="grid gap-1 text-sm tabular-nums">
              {runs.map((run) => (
                <li key={run.getTime()}>
                  <time dateTime={run.toISOString()}>{fmt.run.format(run)}</time>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm">{labels.never}</p>
          )}
        </div>
      )}
    </div>
  )
}

export { CronInput }
