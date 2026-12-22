'use client'

import { CalendarIcon } from 'lucide-react'
import * as React from 'react'
import { AvatarGroup, type AvatarGroupItem } from '@/components/ui/avatar-group'
import { Checkbox } from '@/components/ui/checkbox'
import { GanttChart, type GanttTask } from '@/components/ui/gantt-chart'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'

export type ProjectHealth = 'on-track' | 'at-risk' | 'off-track'
export type RiskSeverity = 'high' | 'medium' | 'low'

export interface TeamProgress {
  id: string
  name: string
  /** Tasks finished. */
  done: number
  /** Tasks in the project for this team. */
  total: number
}

export interface ProjectRisk {
  id: string
  title: string
  severity: RiskSeverity
  owner: string
  /** Handled for now. Mitigated risks stay listed, struck through. */
  mitigated?: boolean
}

export interface ProjectActivity {
  id: string
  person: string
  /** What they did, like "completed" or "commented on". */
  action: string
  /** The task, milestone or file it was done to. */
  target: string
  /** ISO date. */
  time: string
}

export interface Projects03Labels {
  health: Record<ProjectHealth, string>
  severities: Record<RiskSeverity, string>
  progress: string
  milestones: string
  /** `{done}` and `{total}` are replaced. */
  milestonesDone: string
  openRisks: string
  due: string
  /** `{count}` is replaced; negative counts are days late. */
  daysLeft: string
  daysLate: string
  timeline: string
  teams: string
  risks: string
  /** Name of a risk checkbox. `{title}` is replaced. */
  mitigate: string
  activity: string
  members: string
}

export interface Projects03Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  description?: React.ReactNode | null
  health?: ProjectHealth
  /** The delivery date. */
  due?: Date
  members?: AvatarGroupItem[]
  /** Milestones on the timeline. A milestone at progress 1 counts as done. */
  milestones?: GanttTask[]
  teams?: TeamProgress[]
  risks?: ProjectRisk[]
  /** Newest first. */
  activity?: ProjectActivity[]
  /** Called when a risk is checked as mitigated, or unchecked. */
  onRiskChange?: (id: string, mitigated: boolean) => void
  /** Where the timeline's today line goes and what days left count from. Default now. */
  today?: Date
  locale?: string
  labels?: Partial<Projects03Labels>
}

const defaultLabels: Projects03Labels = {
  health: { 'on-track': 'On track', 'at-risk': 'At risk', 'off-track': 'Off track' },
  severities: { high: 'High', medium: 'Medium', low: 'Low' },
  progress: 'Progress',
  milestones: 'Milestones',
  milestonesDone: '{done} of {total} done',
  openRisks: 'Open risks',
  due: 'Due',
  daysLeft: '{count} days left',
  daysLate: '{count} days late',
  timeline: 'Timeline',
  teams: 'Progress by team',
  risks: 'Risks',
  mitigate: 'Mark {title} as mitigated',
  activity: 'Recent activity',
  members: 'Members',
}

// Relative to the day the page loads, so the demo always sits around today.
const day = (offset: number) => {
  const d = new Date()
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset)
}

const defaultMembers: AvatarGroupItem[] = [
  { name: 'Ana Ruiz', description: 'Lead' },
  { name: 'Tom Becker', description: 'Backend' },
  { name: 'Priya Natarajan', description: 'Mobile' },
  { name: 'Leo Martins', description: 'Design' },
  { name: 'Sara Okafor', description: 'QA' },
  { name: 'Kai Tanaka', description: 'Backend' },
]

const defaultMilestones: GanttTask[] = [
  { id: 'm1', name: 'Research', start: day(-24), end: day(-15), progress: 1 },
  { id: 'm2', name: 'Design', start: day(-14), end: day(-5), progress: 1, dependsOn: ['m1'] },
  {
    id: 'm3',
    name: 'API',
    start: day(-8),
    end: day(6),
    progress: 0.6,
    dependsOn: ['m1'],
    color: 'var(--chart-2)',
  },
  {
    id: 'm4',
    name: 'Mobile app',
    start: day(-4),
    end: day(14),
    progress: 0.3,
    dependsOn: ['m2'],
    color: 'var(--chart-3)',
  },
  {
    id: 'm5',
    name: 'Beta',
    start: day(15),
    end: day(21),
    progress: 0,
    dependsOn: ['m3', 'm4'],
    color: 'var(--chart-4)',
  },
]

const defaultTeams: TeamProgress[] = [
  { id: 'design', name: 'Design', done: 18, total: 20 },
  { id: 'backend', name: 'Backend', done: 21, total: 34 },
  { id: 'mobile', name: 'Mobile', done: 9, total: 28 },
  { id: 'qa', name: 'QA', done: 4, total: 16 },
]

const defaultRisks: ProjectRisk[] = [
  {
    id: 'r1',
    title: 'App store review could take a week',
    severity: 'high',
    owner: 'Priya Natarajan',
  },
  {
    id: 'r2',
    title: 'Payments provider changes its API in January',
    severity: 'medium',
    owner: 'Tom Becker',
  },
  {
    id: 'r3',
    title: 'Only one designer over the holidays',
    severity: 'low',
    owner: 'Leo Martins',
    mitigated: true,
  },
]

const defaultActivity: ProjectActivity[] = [
  {
    id: 'a1',
    person: 'Tom Becker',
    action: 'completed',
    target: 'Auth endpoints',
    time: day(0).toISOString(),
  },
  {
    id: 'a2',
    person: 'Priya Natarajan',
    action: 'flagged a risk on',
    target: 'App store review',
    time: day(-1).toISOString(),
  },
  {
    id: 'a3',
    person: 'Leo Martins',
    action: 'shipped',
    target: 'Design',
    time: day(-5).toISOString(),
  },
  {
    id: 'a4',
    person: 'Ana Ruiz',
    action: 'moved the due date of',
    target: 'Beta',
    time: day(-6).toISOString(),
  },
]

const healthTone: Record<ProjectHealth, string> = {
  'on-track': 'bg-chart-2/15 text-chart-2 [&>span]:bg-chart-2',
  'at-risk': 'bg-chart-3/15 text-chart-3 [&>span]:bg-chart-3',
  'off-track': 'bg-destructive/15 text-destructive [&>span]:bg-destructive',
}

const severityTone: Record<RiskSeverity, string> = {
  high: 'border-destructive/40 text-destructive',
  medium: 'border-chart-3/40 text-chart-3',
  low: 'text-muted-foreground',
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

/**
 * A project at a glance: its health, people and due date; overall progress, milestones done, open
 * risks and days left; the milestones on a timeline with today marked; progress by team; the
 * risks, which can be checked off as mitigated; and the latest activity. Progress is added up from
 * the teams and the open risk count follows the checkboxes. Three columns when wide, one when not.
 */
function Projects03({
  title = 'Mobile app launch',
  description = 'The first release of the app on iOS and Android, with sign in and notifications.',
  health = 'at-risk',
  due = day(21),
  members = defaultMembers,
  milestones = defaultMilestones,
  teams = defaultTeams,
  risks: risksProp = defaultRisks,
  activity = defaultActivity,
  onRiskChange,
  today: todayProp,
  locale = 'en-US',
  labels: labelsProp,
  className,
  ...props
}: Projects03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const [risks, setRisks] = React.useState(risksProp)
  const today = todayProp ?? new Date()

  const done = teams.reduce((sum, team) => sum + team.done, 0)
  const total = teams.reduce((sum, team) => sum + team.total, 0)
  const percent = total ? Math.round((done / total) * 100) : 0
  const milestonesDone = milestones.filter((m) => (m.progress ?? 0) >= 1).length
  const open = risks.filter((risk) => !risk.mitigated).length
  const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const daysLeft = Math.round((midnight(due) - midnight(today)) / 864e5)
  const formatDate = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' })

  const stats = [
    { label: labels.progress, value: `${percent}%` },
    {
      label: labels.milestones,
      value: labels.milestonesDone
        .replace('{done}', String(milestonesDone))
        .replace('{total}', String(milestones.length)),
    },
    { label: labels.openRisks, value: String(open) },
    {
      label: labels.due,
      value: (daysLeft < 0 ? labels.daysLate : labels.daysLeft).replace(
        '{count}',
        String(Math.abs(daysLeft)),
      ),
    },
  ]

  const toggleRisk = (id: string, mitigated: boolean) => {
    setRisks((list) => list.map((risk) => (risk.id === id ? { ...risk, mitigated } : risk)))
    onRiskChange?.(id, mitigated)
  }

  return (
    <section
      data-slot="block-projects-03"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 @xl:px-6">
        <header className="flex flex-col gap-4 @3xl:flex-row @3xl:items-start @3xl:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h2 id={headingId} className="text-heading">
                {title}
              </h2>
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-medium text-xs',
                  healthTone[health],
                )}
              >
                <span aria-hidden className="size-1.5 rounded-full" />
                {labels.health[health]}
              </span>
            </div>
            {description && (
              <p className="mt-1 max-w-2xl text-muted-foreground text-sm">{description}</p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-4 text-sm">
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <CalendarIcon aria-hidden className="size-4" />
              <span className="sr-only">{labels.due}</span>
              {formatDate.format(due)}
            </span>
            <AvatarGroup items={members} size="sm" max={4} aria-label={labels.members} />
          </div>
        </header>

        <dl className="grid grid-cols-2 gap-4 @3xl:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="flex flex-col-reverse gap-1 rounded-xl border bg-card p-4"
            >
              <dt className="text-muted-foreground text-sm">{stat.label}</dt>
              <dd className="font-semibold text-xl tabular-nums">{stat.value}</dd>
            </div>
          ))}
        </dl>

        <div className="min-w-0 rounded-xl border bg-card p-4">
          <h3 className="mb-3 font-medium">{labels.timeline}</h3>
          <GanttChart
            tasks={milestones}
            today={today}
            locale={locale}
            labels={{ chart: labels.timeline }}
          />
        </div>

        <div className="grid gap-4 @4xl:grid-cols-3">
          <div className="rounded-xl border bg-card p-4">
            <h3 className="mb-4 font-medium">{labels.teams}</h3>
            <ul className="grid gap-4">
              {teams.map((team) => {
                const value = team.total ? Math.round((team.done / team.total) * 100) : 0
                return (
                  <li key={team.id} className="grid gap-1.5">
                    <div className="flex items-baseline justify-between text-sm">
                      <span id={`${headingId}-${team.id}`}>{team.name}</span>
                      <span className="text-muted-foreground text-xs tabular-nums">
                        {team.done}/{team.total} · {value}%
                      </span>
                    </div>
                    <Progress value={value} aria-labelledby={`${headingId}-${team.id}`} />
                  </li>
                )
              })}
            </ul>
          </div>

          <div className="rounded-xl border bg-card p-4">
            <h3 className="mb-3 font-medium">
              {labels.risks}{' '}
              <span className="font-normal text-muted-foreground text-sm tabular-nums">{open}</span>
            </h3>
            <ul className="grid gap-1">
              {risks.map((risk) => (
                <li
                  key={risk.id}
                  className="flex items-start gap-3 rounded-md p-2 hover:bg-accent/50"
                >
                  <Checkbox
                    id={`${headingId}-${risk.id}`}
                    checked={risk.mitigated ?? false}
                    onCheckedChange={(checked) => toggleRisk(risk.id, checked === true)}
                    aria-label={labels.mitigate.replace('{title}', risk.title)}
                    className="mt-0.5"
                  />
                  <label
                    htmlFor={`${headingId}-${risk.id}`}
                    className="grid min-w-0 flex-1 gap-1 text-sm"
                  >
                    <span className={cn(risk.mitigated && 'text-muted-foreground line-through')}>
                      {risk.title}
                    </span>
                    <span className="flex items-center gap-2 text-muted-foreground text-xs">
                      <span
                        className={cn(
                          'rounded-full border px-1.5 py-px font-medium',
                          severityTone[risk.severity],
                        )}
                      >
                        {labels.severities[risk.severity]}
                      </span>
                      {risk.owner}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border bg-card p-4">
            <h3 className="mb-3 font-medium">{labels.activity}</h3>
            <ol className="grid gap-4">
              {activity.map((item) => (
                <li key={item.id} className="flex gap-3 text-sm">
                  <span
                    aria-hidden
                    className="grid size-7 shrink-0 place-items-center rounded-full bg-muted font-medium text-[0.6875rem]"
                  >
                    {initials(item.person)}
                  </span>
                  <p className="min-w-0 flex-1">
                    <span className="font-medium">{item.person}</span> {item.action}{' '}
                    <span className="font-medium">{item.target}</span>
                    <time dateTime={item.time} className="block text-muted-foreground text-xs">
                      {formatDate.format(new Date(item.time))}
                    </time>
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  )
}

export { Projects03 }
