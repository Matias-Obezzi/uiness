'use client'

import {
  CheckCircle2Icon,
  ChevronRightIcon,
  CircleIcon,
  PlayCircleIcon,
  StickyNoteIcon,
} from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { SyncedTranscript, type TranscriptSegment } from '@/components/ui/synced-transcript'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { VideoPlayer } from '@/components/ui/video-player'
import { cn } from '@/lib/utils'

export interface CourseChapter {
  /** Where it starts, in seconds. */
  time: number
  title: string
}

export interface CourseLesson {
  id: string
  title: string
  /** Length in seconds. */
  duration: number
  /** Already watched to the end. */
  done?: boolean
  src?: string
  poster?: string
  /** A WebVTT file of captions for the player. */
  captions?: string
  chapters?: CourseChapter[]
  transcript?: TranscriptSegment[]
}

export interface CourseModule {
  id: string
  title: string
  lessons: CourseLesson[]
}

export interface CourseNote {
  id: string
  lessonId: string
  /** Where in the lesson, in seconds. */
  time: number
  text: string
}

export interface Learning01Labels {
  lessons: string
  progress: (done: number, total: number) => string
  completed: string
  chapters: string
  notes: string
  transcript: string
  notePlaceholder: string
  addNote: (time: string) => string
  noNotes: string
  noTranscript: string
  jump: (time: string) => string
  markComplete: string
  next: string
}

export interface Learning01Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: string
  modules?: CourseModule[]
  /** The lesson shown first. Defaults to the first one not done. */
  defaultLessonId?: string
  defaultNotes?: CourseNote[]
  /** Called when a lesson is marked complete or not, by the button or by watching to the end. */
  onCompleteChange?: (lessonId: string, done: boolean) => void
  onNoteAdd?: (note: CourseNote) => void
  labels?: Partial<Learning01Labels>
}

const defaultLabels: Learning01Labels = {
  lessons: 'Course content',
  progress: (done, total) => `${done} of ${total} lessons done`,
  completed: 'Completed',
  chapters: 'Chapters',
  notes: 'Notes',
  transcript: 'Transcript',
  notePlaceholder: 'Write a note for this moment…',
  addNote: (time) => `Add note at ${time}`,
  noNotes: 'No notes yet. They keep the moment of the video they belong to.',
  noTranscript: 'This lesson has no transcript.',
  jump: (time) => `Play from ${time}`,
  markComplete: 'Mark complete',
  next: 'Next lesson',
}

const words = (text: string, from: number, step: number) =>
  text.split(' ').map((word, i) => ({ text: word, start: from + i * step }))

// The demo video is six seconds long, so the chapters and the transcript fit in that.
const demo = {
  src: '/video/text-video-background.webm',
  poster: '/img/gallery-1.png',
  captions: '/video/text-video-background.vtt',
  chapters: [
    { time: 0, title: 'Why layout first' },
    { time: 2, title: 'The grid' },
    { time: 4, title: 'Recap' },
  ],
  transcript: [
    { speaker: 'Lena', words: words('Before any color, decide where things go.', 0, 0.25) },
    { speaker: 'Lena', words: words('A grid of eight keeps every gap in step.', 2, 0.25) },
    { speaker: 'Lena', words: words('So: layout, then type, then color.', 4, 0.3) },
  ],
}

const defaultModules: CourseModule[] = [
  {
    id: 'm1',
    title: 'Foundations',
    lessons: [
      { id: 'l1', title: 'Welcome to the course', duration: 154, done: true, ...demo },
      { id: 'l2', title: 'Layout before color', duration: 486, done: true, ...demo },
      { id: 'l3', title: 'Grids and spacing', duration: 612, ...demo },
    ],
  },
  {
    id: 'm2',
    title: 'Type and color',
    lessons: [
      { id: 'l4', title: 'Choosing a type scale', duration: 540, ...demo },
      { id: 'l5', title: 'Color with contrast', duration: 721, ...demo },
      { id: 'l6', title: 'Dark mode without pain', duration: 398, ...demo },
    ],
  },
  {
    id: 'm3',
    title: 'Shipping',
    lessons: [
      { id: 'l7', title: 'Handing off to engineers', duration: 433, ...demo },
      { id: 'l8', title: 'Final project', duration: 905, ...demo },
    ],
  },
]

const defaultNotes: CourseNote[] = [
  { id: 'n1', lessonId: 'l3', time: 2, text: 'Eight point grid: every gap a multiple of 8.' },
]

const clock = (seconds: number) => {
  const s = Math.max(0, Math.floor(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/**
 * A course player: the lesson's video with its chapters, the course in modules down the side
 * with what is done and how long each lesson runs, notes pinned to a moment of the video and a
 * transcript that follows it. Mark a lesson complete, or watch it to the end, and go on to the
 * next.
 */
function Learning01({
  title = 'Interface design, from layout to launch',
  modules = defaultModules,
  defaultLessonId,
  defaultNotes: initialNotes = defaultNotes,
  onCompleteChange,
  onNoteAdd,
  labels: labelsProp,
  className,
  ...props
}: Learning01Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const lessons = modules.flatMap((m) => m.lessons)
  const [done, setDone] = React.useState(
    () => new Set(lessons.filter((l) => l.done).map((l) => l.id)),
  )
  const [current, setCurrent] = React.useState(
    () => defaultLessonId ?? (lessons.find((l) => !l.done) ?? lessons[0])?.id,
  )
  const [time, setTime] = React.useState(0)
  const [notes, setNotes] = React.useState(initialNotes)
  const [draft, setDraft] = React.useState('')
  const player = React.useRef<HTMLDivElement>(null)

  const index = lessons.findIndex((l) => l.id === current)
  const lesson = lessons[index]
  const next = lessons[index + 1]
  const chapters = lesson?.chapters ?? []
  const chapter = chapters.filter((c) => c.time <= time).length - 1
  const lessonNotes = notes.filter((n) => n.lessonId === current).sort((a, b) => a.time - b.time)

  // The player keeps its own ref on the <video>, so seeking reaches it through the frame.
  const seek = (to: number) => {
    const video = player.current?.querySelector('video')
    if (video) video.currentTime = to
    setTime(to)
  }

  const setComplete = (lessonId: string, value: boolean) => {
    if (done.has(lessonId) === value) return
    const nextDone = new Set(done)
    if (value) nextDone.add(lessonId)
    else nextDone.delete(lessonId)
    setDone(nextDone)
    onCompleteChange?.(lessonId, value)
  }

  const open = (lessonId: string) => {
    setCurrent(lessonId)
    setTime(0)
  }

  const addNote = (event: React.FormEvent) => {
    event.preventDefault()
    const text = draft.trim()
    if (!text || !current) return
    const note = { id: `${id}-${notes.length}`, lessonId: current, time, text }
    setNotes([...notes, note])
    setDraft('')
    onNoteAdd?.(note)
  }

  return (
    <section
      data-slot="block-learning-01"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 @md:px-6 @4xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <div>
            <p id={`${id}-title`} className="text-muted-foreground text-sm">
              {title}
            </p>
            <h2 className="font-semibold text-xl tracking-tight @md:text-2xl">{lesson?.title}</h2>
          </div>

          {lesson?.src && (
            <div ref={player}>
              <VideoPlayer
                key={lesson.id}
                src={lesson.src}
                poster={lesson.poster}
                aria-label={lesson.title}
                preload="metadata"
                className="aspect-video w-full"
                videoClassName="object-cover"
                onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
                onEnded={() => setComplete(lesson.id, true)}
              >
                {lesson.captions && (
                  <track kind="captions" src={lesson.captions} srcLang="en" label="English" />
                )}
              </VideoPlayer>
            </div>
          )}

          {chapters.length > 0 && (
            <nav aria-label={labels.chapters}>
              <ol className="flex gap-2 overflow-x-auto pb-1">
                {chapters.map((c, i) => (
                  <li key={c.time} className="shrink-0">
                    <button
                      type="button"
                      aria-current={i === chapter ? 'true' : undefined}
                      aria-label={`${c.title}, ${labels.jump(clock(c.time))}`}
                      onClick={() => seek(c.time)}
                      className="relative flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-[current=true]:border-primary aria-[current=true]:bg-primary/10 pointer-coarse:min-h-11"
                    >
                      <span className="font-mono text-muted-foreground text-xs tabular-nums">
                        {clock(c.time)}
                      </span>
                      {c.title}
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
          )}

          <div className="flex flex-wrap items-center gap-2 border-y py-3">
            <Button
              variant={current && done.has(current) ? 'secondary' : 'outline'}
              aria-pressed={!!current && done.has(current)}
              onClick={() => current && setComplete(current, !done.has(current))}
            >
              <CheckCircle2Icon
                className={cn(current && done.has(current) && 'text-chart-2')}
                aria-hidden="true"
              />
              {current && done.has(current) ? labels.completed : labels.markComplete}
            </Button>
            {next && (
              <Button className="ml-auto" onClick={() => open(next.id)}>
                {labels.next}
                <ChevronRightIcon aria-hidden="true" />
              </Button>
            )}
          </div>

          <Tabs defaultValue="notes">
            <TabsList>
              <TabsTrigger value="notes">
                {labels.notes}
                {lessonNotes.length > 0 && (
                  <span className="text-muted-foreground tabular-nums">{lessonNotes.length}</span>
                )}
              </TabsTrigger>
              <TabsTrigger value="transcript">{labels.transcript}</TabsTrigger>
            </TabsList>
            <TabsContent value="notes" className="flex flex-col gap-3 pt-2">
              <form onSubmit={addNote} className="flex flex-col gap-2">
                <Textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={labels.notePlaceholder}
                  aria-label={labels.notePlaceholder}
                  rows={2}
                />
                <Button type="submit" variant="secondary" className="self-end">
                  <StickyNoteIcon aria-hidden="true" />
                  {labels.addNote(clock(time))}
                </Button>
              </form>
              {lessonNotes.length ? (
                <ul className="flex flex-col gap-2">
                  {lessonNotes.map((note) => (
                    <li key={note.id} className="flex gap-3 rounded-lg border bg-card p-3 text-sm">
                      <button
                        type="button"
                        aria-label={labels.jump(clock(note.time))}
                        onClick={() => seek(note.time)}
                        className="relative h-fit rounded bg-primary/10 px-1.5 py-0.5 font-mono text-primary text-xs tabular-nums outline-none hover:bg-primary/20 focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:after:absolute pointer-coarse:after:-inset-3"
                      >
                        {clock(note.time)}
                      </button>
                      <p className="min-w-0 flex-1">{note.text}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted-foreground text-sm">{labels.noNotes}</p>
              )}
            </TabsContent>
            <TabsContent value="transcript" className="pt-2">
              {lesson?.transcript?.length ? (
                <SyncedTranscript segments={lesson.transcript} time={time} onSeek={seek} />
              ) : (
                <p className="text-muted-foreground text-sm">{labels.noTranscript}</p>
              )}
            </TabsContent>
          </Tabs>
        </div>

        <aside
          aria-labelledby={`${id}-lessons`}
          className="flex h-fit flex-col gap-4 rounded-xl border bg-card p-4 @4xl:sticky @4xl:top-4"
        >
          <div className="flex flex-col gap-2">
            <h3 id={`${id}-lessons`} className="font-semibold">
              {labels.lessons}
            </h3>
            <Progress
              value={lessons.length ? (done.size / lessons.length) * 100 : 0}
              aria-label={labels.progress(done.size, lessons.length)}
              className="h-1.5"
            />
            <p className="text-muted-foreground text-xs">
              {labels.progress(done.size, lessons.length)}
            </p>
          </div>
          {modules.map((module, m) => {
            const finished = module.lessons.filter((l) => done.has(l.id)).length
            return (
              <div key={module.id} className="flex flex-col gap-1">
                <h4 className="flex items-baseline justify-between gap-2 font-medium text-sm">
                  <span>
                    {m + 1}. {module.title}
                  </span>
                  <span className="font-normal text-muted-foreground text-xs tabular-nums">
                    {finished}/{module.lessons.length}
                  </span>
                </h4>
                <ul className="flex flex-col">
                  {module.lessons.map((l) => {
                    const isDone = done.has(l.id)
                    const Icon =
                      l.id === current ? PlayCircleIcon : isDone ? CheckCircle2Icon : CircleIcon
                    return (
                      <li key={l.id}>
                        <button
                          type="button"
                          aria-current={l.id === current ? 'true' : undefined}
                          onClick={() => open(l.id)}
                          className="flex w-full items-start gap-2.5 rounded-md px-2 py-2 text-left text-sm outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-[current=true]:bg-primary/10 aria-[current=true]:font-medium pointer-coarse:min-h-11"
                        >
                          <Icon
                            aria-hidden="true"
                            className={cn(
                              'mt-0.5 size-4 shrink-0',
                              l.id === current
                                ? 'text-primary'
                                : isDone
                                  ? 'text-chart-2'
                                  : 'text-muted-foreground',
                            )}
                          />
                          <span className="min-w-0 flex-1">
                            {l.title}
                            {isDone && <span className="sr-only">, {labels.completed}</span>}
                          </span>
                          <span className="font-mono text-muted-foreground text-xs tabular-nums">
                            {clock(l.duration)}
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )
          })}
        </aside>
      </div>
    </section>
  )
}

export { Learning01 }
