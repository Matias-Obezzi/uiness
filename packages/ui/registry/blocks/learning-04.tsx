'use client'

import {
  CheckIcon,
  ClockIcon,
  GlobeIcon,
  HeartIcon,
  PlayCircleIcon,
  PlayIcon,
  ShieldCheckIcon,
  UsersIcon,
} from 'lucide-react'
import * as React from 'react'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Rating } from '@/components/ui/rating'
import { VideoPlayer } from '@/components/ui/video-player'
import { cn } from '@/lib/utils'

export interface CourseInfo {
  title: string
  subtitle?: string
  /** Like `Bestseller`. */
  badge?: string
  rating: number
  ratings: number
  students: number
  /** As already written text: `Updated December 2026`. */
  updated?: string
  language?: string
  level?: string
  preview?: { src: string; poster?: string; captions?: string }
}

export interface CurriculumSection {
  id: string
  title: string
  lessons: { id: string; title: string; duration: number; preview?: boolean }[]
}

export interface CourseInstructor {
  name: string
  role?: string
  avatar?: string
  bio?: string
  stats?: { label: string; value: string }[]
}

export interface CourseReview {
  id: string
  name: string
  rating: number
  /** As already written text. */
  date: string
  text: string
}

export interface CoursePrice {
  amount: number
  /** The full price, shown struck through when higher. */
  original?: number
  /** ISO code. Default USD. */
  currency?: string
  /** As already written text: `2 days left at this price`. */
  note?: string
}

export interface Learning04Labels {
  students: (n: string) => string
  ratings: (n: string) => string
  learn: string
  curriculum: string
  summary: (sections: number, lessons: number, length: string) => string
  expandAll: string
  collapseAll: string
  preview: string
  previewCourse: string
  instructor: string
  reviews: string
  stars: (n: number) => string
  off: (percent: number) => string
  enroll: string
  enrolled: string
  goToCourse: string
  pricing: string
  wishlist: string
  includes: string
  guarantee: string
}

export interface Learning04Props extends React.ComponentProps<'section'> {
  course?: CourseInfo
  outcomes?: string[]
  curriculum?: CurriculumSection[]
  instructor?: CourseInstructor
  reviews?: CourseReview[]
  price?: CoursePrice
  includes?: string[]
  locale?: string
  onEnroll?: () => void
  onWishlist?: (saved: boolean) => void
  labels?: Partial<Learning04Labels>
}

const defaultLabels: Learning04Labels = {
  students: (n) => `${n} students`,
  ratings: (n) => `${n} ratings`,
  learn: "What you'll learn",
  curriculum: 'Course content',
  summary: (sections, lessons, length) =>
    `${sections} sections · ${lessons} lessons · ${length} in total`,
  expandAll: 'Expand all',
  collapseAll: 'Collapse all',
  preview: 'Preview',
  previewCourse: 'Preview this course',
  instructor: 'Your instructor',
  reviews: 'Student reviews',
  stars: (n) => (n === 1 ? '1 star' : `${n} stars`),
  off: (percent) => `${percent}% off`,
  enroll: 'Enroll now',
  enrolled: "You're enrolled.",
  goToCourse: 'Go to course',
  pricing: 'Price and enrollment',
  wishlist: 'Save to wishlist',
  includes: 'This course includes',
  guarantee: '30 day money back guarantee',
}

const defaultCourse: CourseInfo = {
  title: 'Interface design, from layout to launch',
  subtitle:
    'Learn the order that makes screens calm: layout, then type, then color, then handoff. With real projects and feedback.',
  badge: 'Bestseller',
  rating: 4.8,
  ratings: 2318,
  students: 18_420,
  updated: 'Updated December 2026',
  language: 'English',
  level: 'Beginner to intermediate',
  preview: {
    src: '/video/text-video-background.webm',
    poster: '/img/gallery-1.png',
    captions: '/video/text-video-background.vtt',
  },
}

const defaultOutcomes = [
  'Lay out any screen on a grid that holds up',
  'Pick a type scale and stick to it',
  'Use color with contrast that passes WCAG',
  'Design dark mode without doubling the work',
  'Hand off specs engineers can build from',
  'Ship a full product case study',
]

const defaultCurriculum: CurriculumSection[] = [
  {
    id: 's1',
    title: 'Foundations',
    lessons: [
      { id: 'l1', title: 'Welcome to the course', duration: 154, preview: true },
      { id: 'l2', title: 'Layout before color', duration: 486, preview: true },
      { id: 'l3', title: 'Grids and spacing', duration: 612 },
    ],
  },
  {
    id: 's2',
    title: 'Type and color',
    lessons: [
      { id: 'l4', title: 'Choosing a type scale', duration: 540 },
      { id: 'l5', title: 'Color with contrast', duration: 721 },
      { id: 'l6', title: 'Dark mode without pain', duration: 398 },
    ],
  },
  {
    id: 's3',
    title: 'Shipping',
    lessons: [
      { id: 'l7', title: 'Handing off to engineers', duration: 433 },
      { id: 'l8', title: 'Final project', duration: 905 },
    ],
  },
]

const defaultInstructor: CourseInstructor = {
  name: 'Lena Varga',
  role: 'Design lead, ex Linear and Figma',
  bio: 'Lena has designed products used by millions for twelve years, and taught design to more than forty thousand people. She likes grids, plain words and shipping on Fridays.',
  stats: [
    { label: 'Rating', value: '4.8' },
    { label: 'Students', value: '41,200' },
    { label: 'Courses', value: '4' },
  ],
}

const defaultReviews: CourseReview[] = [
  {
    id: 'r1',
    name: 'Tomás R.',
    rating: 5,
    date: '2 weeks ago',
    text: 'The layout first approach changed how I start every screen. Clear, short lessons.',
  },
  {
    id: 'r2',
    name: 'Aiko N.',
    rating: 5,
    date: '1 month ago',
    text: 'The handoff module alone was worth it. My engineers noticed the difference.',
  },
  {
    id: 'r3',
    name: 'Priya S.',
    rating: 4,
    date: '2 months ago',
    text: 'Great pace. I wanted a little more on motion, but the projects are excellent.',
  },
]

const defaultIncludes = [
  '4.5 hours of video',
  '12 quizzes and a final project',
  'Notes and transcripts',
  'Certificate of completion',
  'Access on phone and TV',
]

const minutes = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
const hours = (seconds: number) => {
  const h = Math.floor(seconds / 3600)
  const m = Math.round((seconds % 3600) / 60)
  return h ? `${h}h ${m}m` : `${m}m`
}

/**
 * A course's page: the pitch with its rating and students, what you will learn, the
 * curriculum with lessons to preview for free, the instructor and reviews with a breakdown of
 * the stars. The price card with the preview video and the enroll button stays in view as the
 * page scrolls.
 */
function Learning04({
  course = defaultCourse,
  outcomes = defaultOutcomes,
  curriculum = defaultCurriculum,
  instructor = defaultInstructor,
  reviews = defaultReviews,
  price = { amount: 49, original: 129, note: '2 days left at this price' },
  includes = defaultIncludes,
  locale,
  onEnroll,
  onWishlist,
  labels: labelsProp,
  className,
  ...props
}: Learning04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [open, setOpen] = React.useState<string[]>([curriculum[0]?.id ?? ''])
  const [preview, setPreview] = React.useState<string | null>(null)
  const [enrolled, setEnrolled] = React.useState(false)
  const [saved, setSaved] = React.useState(false)
  const number = new Intl.NumberFormat(locale)
  const money = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: price.currency ?? 'USD',
    maximumFractionDigits: price.amount % 1 ? 2 : 0,
  })
  const lessons = curriculum.flatMap((s) => s.lessons)
  const total = lessons.reduce((sum, l) => sum + l.duration, 0)
  const allOpen = open.length === curriculum.length
  const discount =
    price.original && price.original > price.amount
      ? Math.round((1 - price.amount / price.original) * 100)
      : 0
  // Stars from 5 down to 1, as shares of the reviews given.
  const breakdown = [5, 4, 3, 2, 1].map((n) => ({
    n,
    share: reviews.length
      ? reviews.filter((r) => Math.round(r.rating) === n).length / reviews.length
      : 0,
  }))

  return (
    <section
      data-slot="block-learning-04"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-6xl gap-x-10 gap-y-10 px-4 py-10 @md:px-6 @4xl:grid-cols-[minmax(0,1fr)_22rem]">
        <header className="flex flex-col gap-4 @4xl:col-start-1">
          {course.badge && (
            <Badge className="w-fit border-chart-4/50 bg-chart-4/20 text-foreground">
              {course.badge}
            </Badge>
          )}
          <h2
            id={`${id}-title`}
            className="text-balance font-bold text-3xl tracking-tight @2xl:text-4xl"
          >
            {course.title}
          </h2>
          {course.subtitle && (
            <p className="text-pretty text-lg text-muted-foreground">{course.subtitle}</p>
          )}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <span className="flex items-center gap-1.5">
              <span className="font-semibold text-chart-4">{course.rating.toFixed(1)}</span>
              <Rating
                readOnly
                allowHalf
                value={Math.round(course.rating * 2) / 2}
                className="text-chart-4 [&_svg]:size-4"
              />
              <span className="text-muted-foreground">
                ({labels.ratings(number.format(course.ratings))})
              </span>
            </span>
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <UsersIcon aria-hidden="true" className="size-4" />
              {labels.students(number.format(course.students))}
            </span>
          </div>
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground text-sm">
            <span>
              {instructor.name}
              {course.level && ` · ${course.level}`}
            </span>
            {course.updated && (
              <span className="flex items-center gap-1.5">
                <ClockIcon aria-hidden="true" className="size-4" />
                {course.updated}
              </span>
            )}
            {course.language && (
              <span className="flex items-center gap-1.5">
                <GlobeIcon aria-hidden="true" className="size-4" />
                {course.language}
              </span>
            )}
          </p>
        </header>

        <aside
          aria-label={labels.pricing}
          className="@4xl:sticky @4xl:top-4 @4xl:col-start-2 @4xl:row-span-6 @4xl:row-start-1 @4xl:self-start"
        >
          <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
            {course.preview && (
              <button
                type="button"
                onClick={() => setPreview('course')}
                className="group relative block aspect-video w-full bg-muted bg-center bg-cover outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
                style={
                  course.preview.poster
                    ? { backgroundImage: `url(${course.preview.poster})` }
                    : undefined
                }
              >
                <span className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                <span className="absolute inset-0 m-auto grid size-14 place-items-center rounded-full bg-white text-black shadow-lg transition-transform group-hover:scale-105 motion-reduce:transition-none">
                  <PlayIcon aria-hidden="true" className="size-6 translate-x-0.5 fill-current" />
                </span>
                <span className="absolute inset-x-0 bottom-3 text-center font-medium text-sm text-white">
                  {labels.previewCourse}
                </span>
              </button>
            )}
            <div className="flex flex-col gap-4 p-5">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-bold text-3xl tabular-nums">
                  {money.format(price.amount)}
                </span>
                {discount > 0 && price.original && (
                  <>
                    <s className="text-muted-foreground tabular-nums">
                      {money.format(price.original)}
                    </s>
                    <span className="font-medium text-chart-2 text-sm">{labels.off(discount)}</span>
                  </>
                )}
              </div>
              {price.note && <p className="font-medium text-destructive text-sm">{price.note}</p>}
              {enrolled ? (
                <div className="flex flex-col gap-2" role="status">
                  <p className="flex items-center gap-2 font-medium text-sm">
                    <CheckIcon aria-hidden="true" className="size-4 text-chart-2" />
                    {labels.enrolled}
                  </p>
                  <Button size="lg" className="w-full">
                    {labels.goToCourse}
                  </Button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Button
                    size="lg"
                    className="flex-1"
                    onClick={() => {
                      setEnrolled(true)
                      onEnroll?.()
                    }}
                  >
                    {labels.enroll}
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    aria-label={labels.wishlist}
                    aria-pressed={saved}
                    onClick={() => {
                      setSaved(!saved)
                      onWishlist?.(!saved)
                    }}
                    className="px-3"
                  >
                    <HeartIcon
                      aria-hidden="true"
                      className={cn(saved && 'fill-destructive text-destructive')}
                    />
                  </Button>
                </div>
              )}
              <p className="flex items-center justify-center gap-1.5 text-muted-foreground text-xs">
                <ShieldCheckIcon aria-hidden="true" className="size-3.5" />
                {labels.guarantee}
              </p>
              {includes.length > 0 && (
                <div className="flex flex-col gap-2 border-t pt-4">
                  <h3 className="font-semibold text-sm">{labels.includes}</h3>
                  <ul className="flex flex-col gap-1.5 text-muted-foreground text-sm">
                    {includes.map((item) => (
                      <li key={item} className="flex gap-2">
                        <CheckIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </aside>

        {outcomes.length > 0 && (
          <div className="flex flex-col gap-4 rounded-2xl border p-6 @4xl:col-start-1">
            <h3 className="font-semibold text-xl">{labels.learn}</h3>
            <ul className="grid gap-x-6 gap-y-2.5 text-sm @xl:grid-cols-2">
              {outcomes.map((o) => (
                <li key={o} className="flex gap-2.5">
                  <CheckIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-chart-2" />
                  {o}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-col gap-3 @4xl:col-start-1">
          <h3 className="font-semibold text-xl">{labels.curriculum}</h3>
          <div className="flex flex-wrap items-center justify-between gap-2 text-muted-foreground text-sm">
            <span>{labels.summary(curriculum.length, lessons.length, hours(total))}</span>
            <Button
              variant="link"
              size="sm"
              className="px-0"
              onClick={() => setOpen(allOpen ? [] : curriculum.map((s) => s.id))}
            >
              {allOpen ? labels.collapseAll : labels.expandAll}
            </Button>
          </div>
          <Accordion
            type="multiple"
            value={open}
            onValueChange={setOpen}
            className="rounded-xl border"
          >
            {curriculum.map((section) => {
              const length = section.lessons.reduce((sum, l) => sum + l.duration, 0)
              return (
                <AccordionItem key={section.id} value={section.id}>
                  <AccordionTrigger className="bg-muted/40 px-4 hover:no-underline">
                    <span className="flex flex-1 flex-wrap justify-between gap-x-4">
                      <span>{section.title}</span>
                      <span className="font-normal text-muted-foreground">
                        {section.lessons.length} · {hours(length)}
                      </span>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="pb-2">
                    <ul>
                      {section.lessons.map((lesson) => (
                        <li key={lesson.id} className="flex items-center gap-3 px-4 py-2 text-sm">
                          <PlayCircleIcon
                            aria-hidden="true"
                            className="size-4 shrink-0 text-muted-foreground"
                          />
                          <span className="min-w-0 flex-1">{lesson.title}</span>
                          {lesson.preview && course.preview && (
                            <Button
                              variant="link"
                              size="sm"
                              className="h-auto px-0"
                              aria-label={`${labels.preview}: ${lesson.title}`}
                              onClick={() => setPreview(lesson.id)}
                            >
                              {labels.preview}
                            </Button>
                          )}
                          <span className="font-mono text-muted-foreground text-xs tabular-nums">
                            {minutes(lesson.duration)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </AccordionContent>
                </AccordionItem>
              )
            })}
          </Accordion>
        </div>

        <div className="flex flex-col gap-4 @4xl:col-start-1">
          <h3 className="font-semibold text-xl">{labels.instructor}</h3>
          <div className="flex items-center gap-4">
            <Avatar className="size-16">
              {instructor.avatar && <AvatarImage src={instructor.avatar} alt="" />}
              <AvatarFallback className="text-lg">
                {instructor.name
                  .split(' ')
                  .map((w) => w[0])
                  .join('')
                  .slice(0, 2)}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="font-semibold">{instructor.name}</p>
              {instructor.role && (
                <p className="text-muted-foreground text-sm">{instructor.role}</p>
              )}
            </div>
          </div>
          {instructor.stats && (
            <dl className="flex flex-wrap gap-x-8 gap-y-2">
              {instructor.stats.map((s) => (
                <div key={s.label} className="flex flex-col-reverse">
                  <dt className="text-muted-foreground text-xs">{s.label}</dt>
                  <dd className="font-semibold tabular-nums">{s.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {instructor.bio && (
            <p className="text-pretty text-muted-foreground text-sm leading-relaxed">
              {instructor.bio}
            </p>
          )}
        </div>

        {reviews.length > 0 && (
          <div className="flex flex-col gap-5 @4xl:col-start-1">
            <h3 className="font-semibold text-xl">{labels.reviews}</h3>
            <div className="grid items-center gap-6 @xl:grid-cols-[auto_1fr]">
              <div className="flex flex-col items-center gap-1">
                <span className="font-bold text-5xl text-chart-4 tabular-nums">
                  {course.rating.toFixed(1)}
                </span>
                <Rating
                  readOnly
                  allowHalf
                  value={Math.round(course.rating * 2) / 2}
                  className="text-chart-4 [&_svg]:size-4"
                />
              </div>
              <ul className="flex flex-col gap-1.5">
                {breakdown.map((b) => (
                  <li key={b.n} className="flex items-center gap-3 text-sm">
                    <span className="w-14 text-muted-foreground">{labels.stars(b.n)}</span>
                    <span
                      aria-hidden="true"
                      className="h-2 flex-1 overflow-hidden rounded-full bg-muted"
                    >
                      <span
                        className="block h-full rounded-full bg-chart-4"
                        style={{ width: `${b.share * 100}%` }}
                      />
                    </span>
                    <span className="w-10 text-right text-muted-foreground tabular-nums">
                      {Math.round(b.share * 100)}%
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <ul className="grid gap-4 @2xl:grid-cols-2">
              {reviews.map((r) => (
                <li key={r.id} className="flex flex-col gap-2 rounded-xl border p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-sm">{r.name}</span>
                    <span className="text-muted-foreground text-xs">{r.date}</span>
                  </div>
                  <Rating readOnly value={r.rating} className="text-chart-4 [&_svg]:size-3.5" />
                  <p className="text-sm">{r.text}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <Dialog open={preview !== null} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {lessons.find((l) => l.id === preview)?.title ?? labels.previewCourse}
            </DialogTitle>
            <DialogDescription>{course.title}</DialogDescription>
          </DialogHeader>
          {course.preview && (
            <VideoPlayer
              src={course.preview.src}
              poster={course.preview.poster}
              aria-label={labels.preview}
              autoPlay
              className="aspect-video w-full"
              videoClassName="object-cover"
            >
              {course.preview.captions && (
                <track kind="captions" src={course.preview.captions} srcLang="en" label="English" />
              )}
            </VideoPlayer>
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}

export { Learning04 }
