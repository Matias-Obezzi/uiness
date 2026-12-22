'use client'

import { FileIcon, FileTextIcon, PaperclipIcon, PlusIcon } from 'lucide-react'
import * as React from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { CommentThread, type CommentUser, type ThreadComment } from '@/components/ui/comment-thread'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { Progress } from '@/components/ui/progress'
import { Sortable, SortableHandle, SortableItem } from '@/components/ui/sortable'
import { cn } from '@/lib/utils'

export type TaskStatus = 'todo' | 'progress' | 'review' | 'done'
export type TaskPriority = 'urgent' | 'high' | 'medium' | 'low'

export interface TaskDetails {
  /** The short reference, like `WEB-212`. */
  key: string
  title: string
  description?: string
  status: TaskStatus
  priority: TaskPriority
  /** A name from `users`, or none. */
  assignee?: string
  /** ISO date, `YYYY-MM-DD`. */
  due?: string
  labels?: string[]
}

export interface Subtask {
  id: string
  title: string
  done?: boolean
}

export interface TaskAttachment {
  id: string
  name: string
  /** Bytes. */
  size: number
  /** MIME type. Images show a thumbnail. */
  type?: string
  url?: string
}

export interface TaskHistoryEntry {
  id: string
  person: string
  /** What changed, like "moved this to In review". */
  text: string
  /** ISO date. */
  time: string
}

export interface Projects04Labels {
  statuses: Record<TaskStatus, string>
  priorities: Record<TaskPriority, string>
  description: string
  subtasks: string
  /** `{done}` and `{total}` are replaced. */
  subtasksDone: string
  addSubtask: string
  add: string
  attachments: string
  history: string
  properties: string
  status: string
  priority: string
  assignee: string
  unassigned: string
  due: string
  labels: string
}

export interface Projects04Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  /** The project it belongs to, shown before the key. */
  project?: React.ReactNode
  task?: TaskDetails
  subtasks?: Subtask[]
  attachments?: TaskAttachment[]
  /** Newest first. */
  history?: TaskHistoryEntry[]
  comments?: ThreadComment[]
  /** Everyone who can comment or be assigned. */
  users?: CommentUser[]
  /** The reader. New comments are theirs. */
  currentUserId?: string
  /** Called with the fields that changed in the properties panel. */
  onTaskChange?: (patch: Partial<TaskDetails>) => void
  /** Called with the whole checklist after a subtask is added, checked or moved. */
  onSubtasksChange?: (subtasks: Subtask[]) => void
  /** Called with a new comment. `parentId` is the comment it answers. */
  onComment?: (body: string, parentId?: string) => void
  /** What "now" is for the comment times. Default the clock. */
  now?: Date
  locale?: string
  labels?: Partial<Projects04Labels>
}

const defaultLabels: Projects04Labels = {
  statuses: { todo: 'To do', progress: 'In progress', review: 'In review', done: 'Done' },
  priorities: { urgent: 'Urgent', high: 'High', medium: 'Medium', low: 'Low' },
  description: 'Description',
  subtasks: 'Subtasks',
  subtasksDone: '{done} of {total}',
  addSubtask: 'Add a subtask',
  add: 'Add',
  attachments: 'Attachments',
  history: 'History',
  properties: 'Properties',
  status: 'Status',
  priority: 'Priority',
  assignee: 'Assignee',
  unassigned: 'Unassigned',
  due: 'Due date',
  labels: 'Labels',
}

const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString()

const defaultTask: TaskDetails = {
  key: 'WEB-212',
  title: 'Redesign the pricing page',
  description:
    'The current page buries the yearly discount and the comparison table is hard to read on phones. Lead with the plans, move the table under them and make it scroll sideways on small screens.',
  status: 'progress',
  priority: 'high',
  assignee: 'Leo Martins',
  due: '2027-01-15',
  labels: ['Design', 'Marketing site'],
}

const defaultSubtasks: Subtask[] = [
  { id: 'st1', title: 'Audit the current page', done: true },
  { id: 'st2', title: 'Wireframes for desktop and mobile', done: true },
  { id: 'st3', title: 'Plan cards with the yearly toggle' },
  { id: 'st4', title: 'Comparison table that scrolls sideways' },
  { id: 'st5', title: 'Copy review with marketing' },
]

const defaultAttachments: TaskAttachment[] = [
  {
    id: 'f1',
    name: 'pricing-hero.png',
    size: 482_000,
    type: 'image/png',
    url: '/img/gallery-2.png',
  },
  {
    id: 'f2',
    name: 'plans-mobile.png',
    size: 311_000,
    type: 'image/png',
    url: '/img/gallery-4.png',
  },
  { id: 'f3', name: 'Pricing brief.pdf', size: 1_240_000, type: 'application/pdf' },
]

const defaultHistory: TaskHistoryEntry[] = [
  { id: 'h1', person: 'Leo Martins', text: 'moved this to In progress', time: hoursAgo(20) },
  { id: 'h2', person: 'Ana Ruiz', text: 'set the priority to High', time: hoursAgo(50) },
  { id: 'h3', person: 'Ana Ruiz', text: 'created this task', time: hoursAgo(74) },
]

const defaultUsers: CommentUser[] = [
  { id: 'me', name: 'You' },
  { id: 'leo', name: 'Leo Martins' },
  { id: 'ana', name: 'Ana Ruiz' },
  { id: 'sara', name: 'Sara Okafor' },
]

const defaultComments: ThreadComment[] = [
  {
    id: 'c1',
    authorId: 'ana',
    body: 'Can we keep the FAQ on the same page? Sales links to it a lot.',
    createdAt: hoursAgo(30),
    replies: [
      {
        id: 'c2',
        authorId: 'leo',
        body: '@Ana yes, it moves under the table.',
        createdAt: hoursAgo(28),
      },
    ],
  },
]

/**
 * One task on its own page: the description, a checklist of subtasks you can tick, add to and
 * reorder (by the grip, or Space and the arrows on a row) with its progress on top, the files
 * attached, the history and the comments. The properties sit in a side panel when there is
 * room and above everything when there is not; each change is reported as a patch.
 */
function Projects04({
  project = 'Website',
  task: taskProp = defaultTask,
  subtasks: subtasksProp = defaultSubtasks,
  attachments = defaultAttachments,
  history = defaultHistory,
  comments: commentsProp = defaultComments,
  users = defaultUsers,
  currentUserId = 'me',
  onTaskChange,
  onSubtasksChange,
  onComment,
  now,
  locale = 'en-US',
  labels: labelsProp,
  className,
  ...props
}: Projects04Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const [task, setTask] = React.useState(taskProp)
  const [subtasks, setSubtasks] = React.useState(subtasksProp)
  const [comments, setComments] = React.useState(commentsProp)
  const [draft, setDraft] = React.useState('')

  const done = subtasks.filter((s) => s.done).length
  const byId = new Map(subtasks.map((s) => [s.id, s]))
  const formatSize = new Intl.NumberFormat(locale, {
    notation: 'compact',
    style: 'unit',
    unit: 'byte',
    unitDisplay: 'narrow',
  })
  const formatDate = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' })

  const change = (patch: Partial<TaskDetails>) => {
    setTask((current) => ({ ...current, ...patch }))
    onTaskChange?.(patch)
  }

  const saveSubtasks = (next: Subtask[]) => {
    setSubtasks(next)
    onSubtasksChange?.(next)
  }

  const addSubtask = (event: React.FormEvent) => {
    event.preventDefault()
    const title = draft.trim()
    if (!title) return
    saveSubtasks([...subtasks, { id: `st-${Date.now()}`, title }])
    setDraft('')
  }

  const comment = (body: string, parentId?: string) => {
    const entry: ThreadComment = {
      id: `c-${Date.now()}`,
      authorId: currentUserId,
      body,
      createdAt: new Date(),
    }
    setComments((list) =>
      parentId
        ? list.map((c) =>
            c.id === parentId ? { ...c, replies: [...(c.replies ?? []), entry] } : c,
          )
        : [...list, entry],
    )
    onComment?.(body, parentId)
  }

  const field = (id: string, label: string, control: React.ReactNode) => (
    <div className="grid gap-1.5">
      <label htmlFor={`${headingId}-${id}`} className="text-muted-foreground text-xs">
        {label}
      </label>
      {control}
    </div>
  )

  return (
    <section
      data-slot="block-projects-04"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-6xl items-start gap-8 px-4 py-10 @xl:px-6 @4xl:grid-cols-[minmax(0,1fr)_17rem]">
        <header className="@4xl:col-span-2">
          <p className="text-muted-foreground text-sm">
            {project} / <span className="tabular-nums">{task.key}</span>
          </p>
          <h2 id={headingId} className="mt-1 text-heading">
            {task.title}
          </h2>
        </header>

        <aside
          aria-label={labels.properties}
          className="grid gap-4 rounded-xl border bg-card p-4 @xl:grid-cols-2 @4xl:order-last @4xl:grid-cols-1"
        >
          {field(
            'status',
            labels.status,
            <NativeSelect
              id={`${headingId}-status`}
              value={task.status}
              onChange={(event) => change({ status: event.target.value as TaskStatus })}
              className="w-full"
            >
              {(Object.keys(labels.statuses) as TaskStatus[]).map((status) => (
                <option key={status} value={status}>
                  {labels.statuses[status]}
                </option>
              ))}
            </NativeSelect>,
          )}
          {field(
            'priority',
            labels.priority,
            <NativeSelect
              id={`${headingId}-priority`}
              value={task.priority}
              onChange={(event) => change({ priority: event.target.value as TaskPriority })}
              className="w-full"
            >
              {(Object.keys(labels.priorities) as TaskPriority[]).map((priority) => (
                <option key={priority} value={priority}>
                  {labels.priorities[priority]}
                </option>
              ))}
            </NativeSelect>,
          )}
          {field(
            'assignee',
            labels.assignee,
            <NativeSelect
              id={`${headingId}-assignee`}
              value={task.assignee ?? ''}
              onChange={(event) => change({ assignee: event.target.value || undefined })}
              className="w-full"
            >
              <option value="">{labels.unassigned}</option>
              {users.map((user) => (
                <option key={user.id} value={user.name}>
                  {user.name}
                </option>
              ))}
            </NativeSelect>,
          )}
          {field(
            'due',
            labels.due,
            <Input
              id={`${headingId}-due`}
              type="date"
              value={task.due ?? ''}
              onChange={(event) => change({ due: event.target.value || undefined })}
            />,
          )}
          {task.labels && task.labels.length > 0 && (
            <div className="grid gap-1.5">
              <span className="text-muted-foreground text-xs">{labels.labels}</span>
              <div className="flex flex-wrap gap-1">
                {task.labels.map((label) => (
                  <Badge key={label} variant="outline" className="font-normal">
                    {label}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </aside>

        <div className="flex min-w-0 flex-col gap-8">
          {task.description && (
            <div>
              <h3 className="mb-2 font-medium">{labels.description}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">{task.description}</p>
            </div>
          )}

          <div>
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <h3 id={`${headingId}-subtasks`} className="font-medium">
                {labels.subtasks}
              </h3>
              <span className="text-muted-foreground text-sm tabular-nums">
                {labels.subtasksDone
                  .replace('{done}', String(done))
                  .replace('{total}', String(subtasks.length))}
              </span>
            </div>
            <Progress
              value={subtasks.length ? (done / subtasks.length) * 100 : 0}
              aria-labelledby={`${headingId}-subtasks`}
              className="mb-3 h-1.5"
            />
            <Sortable
              items={subtasks.map((s) => s.id)}
              onReorder={(ids) => saveSubtasks(ids.flatMap((id) => byId.get(id) ?? []))}
              withHandle
              aria-labelledby={`${headingId}-subtasks`}
              className="gap-1"
            >
              {(id) => {
                const subtask = byId.get(id)
                if (!subtask) return null
                return (
                  <SortableItem
                    key={id}
                    id={id}
                    aria-label={subtask.title}
                    className="gap-3 border-transparent px-1"
                  >
                    <SortableHandle className="relative pointer-coarse:after:absolute pointer-coarse:after:-inset-2.5" />
                    <Checkbox
                      id={`${headingId}-${id}`}
                      checked={subtask.done ?? false}
                      // Space ticks the box; without this the row would take it as "pick up".
                      onKeyDown={(event) => event.stopPropagation()}
                      onCheckedChange={(checked) =>
                        saveSubtasks(
                          subtasks.map((s) => (s.id === id ? { ...s, done: checked === true } : s)),
                        )
                      }
                    />
                    <label
                      htmlFor={`${headingId}-${id}`}
                      className={cn('flex-1', subtask.done && 'text-muted-foreground line-through')}
                    >
                      {subtask.title}
                    </label>
                  </SortableItem>
                )
              }}
            </Sortable>
            <form onSubmit={addSubtask} className="mt-2 flex gap-2">
              <Input
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder={labels.addSubtask}
                aria-label={labels.addSubtask}
              />
              <Button type="submit" variant="outline" disabled={!draft.trim()}>
                <PlusIcon />
                {labels.add}
              </Button>
            </form>
          </div>

          {attachments.length > 0 && (
            <div>
              <h3 className="mb-3 flex items-center gap-2 font-medium">
                <PaperclipIcon aria-hidden className="size-4" />
                {labels.attachments}
              </h3>
              <ul className="grid gap-3 @lg:grid-cols-2 @2xl:grid-cols-3">
                {attachments.map((file) => {
                  const image = file.type?.startsWith('image/') && file.url
                  const Icon = file.type === 'application/pdf' ? FileTextIcon : FileIcon
                  const body = (
                    <>
                      <span className="grid aspect-video place-items-center overflow-hidden bg-muted">
                        {image ? (
                          <img src={file.url} alt="" className="size-full object-cover" />
                        ) : (
                          <Icon aria-hidden className="size-8 text-muted-foreground" />
                        )}
                      </span>
                      <span className="flex items-baseline justify-between gap-2 px-3 py-2 text-sm">
                        <span className="truncate">{file.name}</span>
                        <span className="shrink-0 text-muted-foreground text-xs">
                          {formatSize.format(file.size)}
                        </span>
                      </span>
                    </>
                  )
                  return (
                    <li key={file.id} className="overflow-hidden rounded-lg border">
                      {file.url ? (
                        <a
                          href={file.url}
                          download={file.name}
                          className="flex flex-col outline-none hover:bg-accent/50 focus-visible:ring-[3px] focus-visible:ring-ring/50"
                        >
                          {body}
                        </a>
                      ) : (
                        <div className="flex flex-col">{body}</div>
                      )}
                    </li>
                  )
                })}
              </ul>
            </div>
          )}

          {history.length > 0 && (
            <div>
              <h3 className="mb-3 font-medium">{labels.history}</h3>
              <ol className="grid gap-2 border-l pl-4">
                {history.map((entry) => (
                  <li key={entry.id} className="text-muted-foreground text-sm">
                    <span className="font-medium text-foreground">{entry.person}</span> {entry.text}
                    {' · '}
                    <time dateTime={entry.time}>{formatDate.format(new Date(entry.time))}</time>
                  </li>
                ))}
              </ol>
            </div>
          )}

          <CommentThread
            comments={comments}
            users={users}
            currentUserId={currentUserId}
            onComment={comment}
            now={now}
            locale={locale}
          />
        </div>
      </div>
    </section>
  )
}

export { Projects04 }
