'use client'

import { AwardIcon, FlameIcon, PlayIcon, StarIcon } from 'lucide-react'
import * as React from 'react'
import { ActivityHeatmap } from '@/components/ui/activity-heatmap'
import { type ActivityRing, ActivityRings } from '@/components/ui/activity-rings'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { cn } from '@/lib/utils'

export interface LearnerCourse {
  id: string
  title: string
  instructor: string
  /** 0 to 1. */
  progress: number
  image?: string
  /** The lesson to pick up from. */
  nextLesson?: string
  /** As already written text: `12 min left`. */
  left?: string
}

export interface RecommendedCourse {
  id: string
  title: string
  instructor: string
  rating: number
  /** Like `Beginner`. */
  level?: string
  image?: string
}

export interface Certificate {
  id: string
  course: string
  /** As already written text. */
  date: string
  href?: string
}

export interface Learning03Labels {
  greeting: (name: string) => string
  streak: (days: number) => string
  week: string
  /** Monday first; the first letter shows. */
  weekdays: string[]
  studied: string
  missed: string
  continueLearning: string
  resume: string
  goals: string
  activity: string
  activityDay: (value: number, date: string) => string
  myCourses: string
  filter: string
  inProgress: string
  completed: string
  all: string
  percent: (n: number) => string
  open: string
  noCourses: string
  recommended: string
  rating: (n: number) => string
  certificates: string
  view: string
}

export interface Learning03Props extends React.ComponentProps<'section'> {
  name?: string
  /** Days in a row with some study. */
  streak?: number
  /** This week, Monday first: whether each day had some study. */
  week?: boolean[]
  rings?: ActivityRing[]
  /** Lessons per day, by ISO date. */
  activity?: Record<string, number>
  /** The last day the heatmap shows. Default today. */
  activityEnd?: string
  courses?: LearnerCourse[]
  recommended?: RecommendedCourse[]
  certificates?: Certificate[]
  onResume?: (courseId: string) => void
  onOpenCourse?: (courseId: string) => void
  labels?: Partial<Learning03Labels>
}

const defaultLabels: Learning03Labels = {
  greeting: (name) => `Welcome back, ${name}`,
  streak: (days) => `${days} day streak`,
  week: 'This week',
  weekdays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  studied: 'studied',
  missed: 'no study',
  continueLearning: 'Continue learning',
  resume: 'Resume',
  goals: 'Weekly goals',
  activity: 'Learning activity',
  activityDay: (value, date) => `${value} ${value === 1 ? 'lesson' : 'lessons'} on ${date}`,
  myCourses: 'My courses',
  filter: 'Show courses',
  inProgress: 'In progress',
  completed: 'Completed',
  all: 'All',
  percent: (n) => `${n}% complete`,
  open: 'Open',
  noCourses: 'Nothing here yet.',
  recommended: 'Recommended for you',
  rating: (n) => `Rated ${n} out of 5`,
  certificates: 'Certificates',
  view: 'View',
}

const defaultCourses: LearnerCourse[] = [
  {
    id: 'ui',
    title: 'Interface design, from layout to launch',
    instructor: 'Lena Varga',
    progress: 0.42,
    image: '/img/gallery-1.png',
    nextLesson: 'Grids and spacing',
    left: '10 min left',
  },
  {
    id: 'motion',
    title: 'Motion for product teams',
    instructor: 'Kofi Mensah',
    progress: 0.78,
    image: '/img/gallery-2.png',
  },
  {
    id: 'a11y',
    title: 'Accessible components',
    instructor: 'Ines Duarte',
    progress: 0.12,
    image: '/img/gallery-3.png',
  },
  {
    id: 'type',
    title: 'Typography that reads',
    instructor: 'Lena Varga',
    progress: 1,
    image: '/img/gallery-4.png',
  },
]

const defaultRecommended: RecommendedCourse[] = [
  {
    id: 'sys',
    title: 'Design systems at scale',
    instructor: 'Mara Lind',
    rating: 4.8,
    level: 'Intermediate',
    image: '/img/gallery-5.png',
  },
  {
    id: 'proto',
    title: 'Prototyping in code',
    instructor: 'Kofi Mensah',
    rating: 4.6,
    level: 'Beginner',
    image: '/img/gallery-2.png',
  },
]

const defaultCertificates: Certificate[] = [
  { id: 'c1', course: 'Typography that reads', date: 'Nov 28, 2026', href: '#' },
  { id: 'c2', course: 'Color for interfaces', date: 'Aug 14, 2026', href: '#' },
]

const defaultRings: ActivityRing[] = [
  { label: 'Minutes', value: 145, goal: 180, unit: 'min' },
  { label: 'Lessons', value: 9, goal: 10 },
  { label: 'Quizzes', value: 3, goal: 2 },
]

// A year of made up study, the same on every render so the server and client agree.
const demoActivity = Object.fromEntries(
  Array.from({ length: 364 }, (_, i) => {
    const d = new Date(2026, 11, 20 - i)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    return [key, [0, 2, 1, 3, 0, 4, 1, 2, 0, 5, 2][(i * 7 + Math.floor(i / 9)) % 11] ?? 0]
  }),
)

const cover = 'bg-muted bg-cover bg-center'

/**
 * A learner's home: the course to pick up where they left off, the streak and this week's
 * days, weekly goals as activity rings, months of study as a heatmap, their courses filtered by
 * progress, what to take next and the certificates earned.
 */
function Learning03({
  name = 'Sam',
  streak = 12,
  week = [true, true, true, false, true, false, false],
  rings = defaultRings,
  activity = demoActivity,
  activityEnd = '2026-12-20',
  courses = defaultCourses,
  recommended = defaultRecommended,
  certificates = defaultCertificates,
  onResume,
  onOpenCourse,
  labels: labelsProp,
  className,
  ...props
}: Learning03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [filter, setFilter] = React.useState('progress')
  const resume = courses.find((c) => c.progress < 1)
  const shown = courses.filter((c) =>
    filter === 'all' ? true : filter === 'done' ? c.progress >= 1 : c.progress < 1,
  )

  return (
    <section
      data-slot="block-learning-03"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 @md:px-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h2 id={`${id}-title`} className="font-semibold text-2xl tracking-tight">
            {labels.greeting(name)}
          </h2>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-chart-4/15 px-3 py-1 font-medium text-sm">
              <FlameIcon aria-hidden="true" className="size-4 fill-chart-4 text-chart-4" />
              {labels.streak(streak)}
            </p>
            <ol aria-label={labels.week} className="flex gap-1">
              {labels.weekdays.map((day, i) => (
                <li
                  // biome-ignore lint/suspicious/noArrayIndexKey: the days are positions in the week
                  key={i}
                  className={cn(
                    'grid size-7 place-items-center rounded-full font-medium text-xs',
                    week[i]
                      ? 'bg-chart-4/25 text-foreground ring-1 ring-chart-4 ring-inset'
                      : 'bg-muted text-muted-foreground',
                  )}
                >
                  <span aria-hidden="true">{day.slice(0, 1)}</span>
                  <span className="sr-only">{`${day}: ${week[i] ? labels.studied : labels.missed}`}</span>
                </li>
              ))}
            </ol>
          </div>
        </header>

        <div className="grid gap-6 @3xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          {resume && (
            <article
              aria-labelledby={`${id}-resume`}
              className="flex flex-col overflow-hidden rounded-2xl border bg-card @xl:flex-row"
            >
              <div
                className={cn(cover, 'relative aspect-video @xl:aspect-auto @xl:w-2/5')}
                style={resume.image ? { backgroundImage: `url(${resume.image})` } : undefined}
              >
                <span className="absolute inset-0 m-auto grid size-12 place-items-center rounded-full bg-black/55 text-white backdrop-blur-sm">
                  <PlayIcon aria-hidden="true" className="size-5 fill-current" />
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-3 p-5">
                <p className="font-medium text-muted-foreground text-xs uppercase tracking-wider">
                  {labels.continueLearning}
                </p>
                <h3 id={`${id}-resume`} className="font-semibold text-lg leading-snug">
                  {resume.title}
                </h3>
                {resume.nextLesson && (
                  <p className="text-muted-foreground text-sm">
                    {resume.nextLesson}
                    {resume.left && ` · ${resume.left}`}
                  </p>
                )}
                <div className="mt-auto flex flex-col gap-1.5">
                  <Progress
                    value={resume.progress * 100}
                    aria-label={labels.percent(Math.round(resume.progress * 100))}
                    className="h-1.5"
                  />
                  <span className="text-muted-foreground text-xs">
                    {labels.percent(Math.round(resume.progress * 100))}
                  </span>
                </div>
                <Button className="self-start" onClick={() => onResume?.(resume.id)}>
                  <PlayIcon aria-hidden="true" />
                  {labels.resume}
                </Button>
              </div>
            </article>
          )}
          <div className="flex flex-col gap-2">
            <h3 className="font-semibold">{labels.goals}</h3>
            <ActivityRings rings={rings} className="flex-1 justify-center" />
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border bg-card p-5">
          <h3 className="font-semibold">{labels.activity}</h3>
          <ActivityHeatmap
            data={activity}
            endDate={activityEnd}
            weekStart={1}
            cellSize={15}
            color="var(--chart-4)"
            aria-label={labels.activity}
            formatDay={({ value, date }) =>
              labels.activityDay(
                value,
                date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
              )
            }
          />
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-semibold text-lg">{labels.myCourses}</h3>
            <SegmentedControl
              aria-label={labels.filter}
              value={filter}
              onValueChange={setFilter}
              size="sm"
            >
              <SegmentedControlItem value="progress">{labels.inProgress}</SegmentedControlItem>
              <SegmentedControlItem value="done">{labels.completed}</SegmentedControlItem>
              <SegmentedControlItem value="all">{labels.all}</SegmentedControlItem>
            </SegmentedControl>
          </div>
          {shown.length ? (
            <ul className="grid gap-4 @xl:grid-cols-2 @4xl:grid-cols-3">
              {shown.map((course) => {
                const pct = Math.round(course.progress * 100)
                return (
                  <li
                    key={course.id}
                    className="flex flex-col overflow-hidden rounded-xl border bg-card"
                  >
                    <div
                      className={cn(cover, 'aspect-[16/7]')}
                      style={course.image ? { backgroundImage: `url(${course.image})` } : undefined}
                    />
                    <div className="flex flex-1 flex-col gap-2 p-4">
                      <h4 className="font-medium leading-snug">{course.title}</h4>
                      <p className="text-muted-foreground text-sm">{course.instructor}</p>
                      <div className="mt-auto flex items-center gap-3 pt-2">
                        <Progress
                          value={pct}
                          aria-label={`${course.title}: ${labels.percent(pct)}`}
                          className={cn('h-1.5', pct >= 100 && '[&>*]:bg-chart-2')}
                        />
                        <span className="text-muted-foreground text-xs tabular-nums">{pct}%</span>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        className="self-start"
                        aria-label={`${labels.open}: ${course.title}`}
                        onClick={() => onOpenCourse?.(course.id)}
                      >
                        {labels.open}
                      </Button>
                    </div>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="text-muted-foreground text-sm">{labels.noCourses}</p>
          )}
        </div>

        <div className="grid gap-6 @3xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          {recommended.length > 0 && (
            <div className="flex flex-col gap-3">
              <h3 className="font-semibold text-lg">{labels.recommended}</h3>
              <ul className="grid gap-3 @xl:grid-cols-2">
                {recommended.map((course) => (
                  <li key={course.id} className="flex gap-3 rounded-xl border bg-card p-3">
                    <div
                      className={cn(cover, 'size-16 shrink-0 rounded-lg')}
                      style={course.image ? { backgroundImage: `url(${course.image})` } : undefined}
                    />
                    <div className="flex min-w-0 flex-col gap-0.5 text-sm">
                      <button
                        type="button"
                        onClick={() => onOpenCourse?.(course.id)}
                        className="text-left font-medium leading-snug underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
                      >
                        {course.title}
                      </button>
                      <span className="text-muted-foreground">{course.instructor}</span>
                      <span className="flex items-center gap-1 text-xs">
                        <StarIcon
                          aria-hidden="true"
                          className="size-3.5 fill-chart-4 text-chart-4"
                        />
                        <span aria-hidden="true">{course.rating.toFixed(1)}</span>
                        <span className="sr-only">{labels.rating(course.rating)}</span>
                        {course.level && (
                          <span className="text-muted-foreground"> · {course.level}</span>
                        )}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {certificates.length > 0 && (
            <div className="flex flex-col gap-3">
              <h3 className="font-semibold text-lg">{labels.certificates}</h3>
              <ul className="flex flex-col divide-y rounded-xl border bg-card">
                {certificates.map((c) => (
                  <li key={c.id} className="flex items-center gap-3 p-3 text-sm">
                    <AwardIcon aria-hidden="true" className="size-5 shrink-0 text-chart-4" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{c.course}</span>
                      <span className="text-muted-foreground text-xs">{c.date}</span>
                    </span>
                    {c.href && (
                      <Button variant="ghost" size="sm" asChild>
                        <a href={c.href} aria-label={`${labels.view}: ${c.course}`}>
                          {labels.view}
                        </a>
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export { Learning03 }
