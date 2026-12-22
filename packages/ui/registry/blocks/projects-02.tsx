'use client'

import * as React from 'react'
import { Kanban, KanbanCard, KanbanColumn, KanbanHandle } from '@/components/ui/kanban'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'

export interface SprintColumn {
  id: string
  label: string
  /** Most stories the column should hold across every lane. Over it, the header turns red. */
  limit?: number
}

export interface SprintStory {
  id: string
  /** The short reference, like `APP-31`. */
  key: string
  title: string
  /** Story points, the size estimate the totals add up. */
  points: number
  /** Whose lane it sits in. One of `people`. */
  assignee: string
  /** Id of the column it starts in. */
  status: string
}

export interface Projects02Labels {
  /** `{done}` and `{total}` are replaced. */
  progress: string
  /** `{count}` is replaced. */
  points: string
  /** `{count}` and `{limit}` are replaced. */
  wip: string
  overLimit: string
  /** Name of one cell of the board. `{person}` and `{column}` are replaced. */
  cell: string
  /** Read out for a card. `{key}`, `{title}` and `{points}` are replaced. */
  story: string
}

export interface Projects02Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  description?: React.ReactNode | null
  /** The columns, left to right. The last one counts as done. */
  columns?: SprintColumn[]
  /** One swimlane each, top to bottom. Default everyone with a story, in the order they appear. */
  people?: string[]
  stories?: SprintStory[]
  /** Called when a story lands in another column or another person's lane. */
  onMove?: (storyId: string, to: { status: string; assignee: string }) => void
  labels?: Partial<Projects02Labels>
}

const defaultLabels: Projects02Labels = {
  progress: '{done} of {total} points done',
  points: '{count} pts',
  wip: '{count}/{limit}',
  overLimit: 'over the limit',
  cell: '{person}, {column}',
  story: '{key}, {title}, {points} points',
}

const defaultColumns: SprintColumn[] = [
  { id: 'todo', label: 'To do' },
  { id: 'progress', label: 'In progress', limit: 3 },
  { id: 'review', label: 'In review', limit: 2 },
  { id: 'done', label: 'Done' },
]

const defaultStories: SprintStory[] = [
  {
    id: 's1',
    key: 'APP-31',
    title: 'Sign in with a magic link',
    points: 5,
    assignee: 'Ana Ruiz',
    status: 'progress',
  },
  {
    id: 's2',
    key: 'APP-34',
    title: 'Rate limit login attempts',
    points: 3,
    assignee: 'Ana Ruiz',
    status: 'todo',
  },
  {
    id: 's3',
    key: 'APP-28',
    title: 'Session list in settings',
    points: 2,
    assignee: 'Ana Ruiz',
    status: 'done',
  },
  {
    id: 's4',
    key: 'APP-36',
    title: 'Push notifications on Android',
    points: 8,
    assignee: 'Tom Becker',
    status: 'progress',
  },
  {
    id: 's5',
    key: 'APP-37',
    title: 'Notification preferences page',
    points: 3,
    assignee: 'Tom Becker',
    status: 'todo',
  },
  {
    id: 's6',
    key: 'APP-30',
    title: 'Badge count on the app icon',
    points: 2,
    assignee: 'Tom Becker',
    status: 'review',
  },
  {
    id: 's7',
    key: 'APP-33',
    title: 'Offline mode for the inbox',
    points: 8,
    assignee: 'Priya Natarajan',
    status: 'progress',
  },
  {
    id: 's8',
    key: 'APP-29',
    title: 'Crash on rotate in the editor',
    points: 1,
    assignee: 'Priya Natarajan',
    status: 'done',
  },
  {
    id: 's9',
    key: 'APP-38',
    title: 'Swipe to archive',
    points: 3,
    assignee: 'Priya Natarajan',
    status: 'todo',
  },
]

/** Lane and column in one key, so a single board can hold every cell. */
const SEP = '::'
const cellId = (person: string, column: string) => `${person}${SEP}${column}`
const splitCell = (id: string) => {
  const at = id.lastIndexOf(SEP)
  return { assignee: id.slice(0, at), status: id.slice(at + SEP.length) }
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

/**
 * A sprint board with a swimlane per person. Stories move between columns and between lanes, by
 * pointer from their grip or with Space and the arrow keys: left and right walk the columns and
 * carry on into the next lane, which is how a story changes hands from the keyboard. The column
 * headers count stories against their WIP limit and add up points; each lane adds up its own; the
 * bar on top follows the points in the last column.
 */
function Projects02({
  title = 'Sprint 14',
  description = 'Dec 9 – Dec 22 · Ship sign in and notifications.',
  columns = defaultColumns,
  people: peopleProp,
  stories = defaultStories,
  onMove,
  labels: labelsProp,
  className,
  ...props
}: Projects02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const people = peopleProp ?? [...new Set(stories.map((story) => story.assignee))]
  const order = people.flatMap((person) => columns.map((column) => cellId(person, column.id)))
  const [groups, setGroups] = React.useState(() =>
    Object.fromEntries(
      people.flatMap((person) =>
        columns.map((column) => [
          cellId(person, column.id),
          stories
            .filter((story) => story.assignee === person && story.status === column.id)
            .map((story) => story.id),
        ]),
      ),
    ),
  )

  const byId = new Map(stories.map((story) => [story.id, story]))
  const sum = (ids: string[]) => ids.reduce((total, id) => total + (byId.get(id)?.points ?? 0), 0)
  const inColumn = (columnId: string) =>
    people.flatMap((person) => groups[cellId(person, columnId)] ?? [])
  const inLane = (person: string) =>
    columns.flatMap((column) => groups[cellId(person, column.id)] ?? [])
  const total = sum(Object.values(groups).flat())
  const doneColumn = columns[columns.length - 1]
  const done = doneColumn ? sum(inColumn(doneColumn.id)) : 0
  const template = { gridTemplateColumns: `repeat(${columns.length}, minmax(13rem, 1fr))` }
  const progressText = labels.progress
    .replace('{done}', String(done))
    .replace('{total}', String(total))

  const card = (id: string) => {
    const story = byId.get(id)
    if (!story) return null
    return (
      <KanbanCard
        key={id}
        id={id}
        aria-label={labels.story
          .replace('{key}', story.key)
          .replace('{title}', story.title)
          .replace('{points}', String(story.points))}
      >
        <KanbanHandle className="relative -ml-1 pointer-coarse:after:absolute pointer-coarse:after:-inset-2.5" />
        <div className="grid min-w-0 flex-1 gap-1.5">
          <span className="text-muted-foreground text-xs tabular-nums">{story.key}</span>
          <span className="leading-snug">{story.title}</span>
        </div>
        <span
          aria-hidden
          className="grid h-6 min-w-6 shrink-0 place-items-center rounded-full bg-muted px-1.5 font-medium text-xs tabular-nums"
        >
          {story.points}
        </span>
      </KanbanCard>
    )
  }

  return (
    <section
      data-slot="block-projects-02"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 @xl:px-6">
        <header className="flex flex-col gap-4 @3xl:flex-row @3xl:items-end @3xl:justify-between">
          <div>
            <h2 id={headingId} className="text-heading">
              {title}
            </h2>
            {description && <p className="mt-1 text-muted-foreground text-sm">{description}</p>}
          </div>
          <div className="grid w-full gap-1.5 @3xl:w-72">
            <p className="text-muted-foreground text-sm tabular-nums">{progressText}</p>
            <Progress value={total ? (done / total) * 100 : 0} aria-label={progressText} />
          </div>
        </header>

        <div className="overflow-x-auto rounded-xl border bg-card p-3">
          <div
            className="grid gap-2"
            style={{ ...template, minWidth: `${columns.length * 13.5}rem` }}
          >
            {columns.map((column) => {
              const ids = inColumn(column.id)
              const over = column.limit != null && ids.length > column.limit
              return (
                <div
                  key={column.id}
                  data-over-limit={over ? '' : undefined}
                  className="flex items-baseline justify-between gap-2 rounded-md px-2 py-1.5 font-medium text-sm data-[over-limit]:bg-destructive/10 data-[over-limit]:text-destructive"
                >
                  <span>
                    {column.label}{' '}
                    <span className="font-normal text-muted-foreground tabular-nums in-data-[over-limit]:text-destructive">
                      {column.limit != null
                        ? labels.wip
                            .replace('{count}', String(ids.length))
                            .replace('{limit}', String(column.limit))
                        : ids.length}
                    </span>
                    {over && <span className="sr-only">, {labels.overLimit}</span>}
                  </span>
                  <span className="font-normal text-muted-foreground text-xs tabular-nums">
                    {labels.points.replace('{count}', String(sum(ids)))}
                  </span>
                </div>
              )
            })}
          </div>

          <Kanban
            groups={groups}
            order={order}
            withHandle
            onChange={(next, change) => {
              setGroups(next)
              if (change.from.containerId !== change.to.containerId) {
                onMove?.(change.id, splitCell(change.to.containerId))
              }
            }}
            overlay={card}
            className="mt-2 grid items-stretch gap-x-2 gap-y-2 overflow-visible"
            style={{ ...template, minWidth: `${columns.length * 13.5}rem` }}
          >
            {(id, ids) => {
              const { assignee, status } = splitCell(id)
              const column = columns.find((c) => c.id === status)
              const first = status === columns[0]?.id
              return (
                <React.Fragment key={id}>
                  {first && (
                    <div className="col-span-full mt-2 flex items-center gap-2 border-t pt-3 text-sm first:mt-0 first:border-t-0 first:pt-0">
                      <span
                        aria-hidden
                        className="grid size-7 place-items-center rounded-full bg-muted font-medium text-[0.6875rem]"
                      >
                        {initials(assignee)}
                      </span>
                      <span className="font-medium">{assignee}</span>
                      <span className="text-muted-foreground text-xs tabular-nums">
                        {labels.points.replace('{count}', String(sum(inLane(assignee))))}
                      </span>
                    </div>
                  )}
                  <KanbanColumn
                    id={id}
                    className="w-auto"
                    title={
                      <span className="sr-only">
                        {labels.cell
                          .replace('{person}', assignee)
                          .replace('{column}', column?.label ?? status)}
                      </span>
                    }
                  >
                    {ids.map(card)}
                  </KanbanColumn>
                </React.Fragment>
              )
            }}
          </Kanban>
        </div>
      </div>
    </section>
  )
}

export { Projects02 }
