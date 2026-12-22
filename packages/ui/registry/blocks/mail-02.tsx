'use client'

import {
  CalendarClockIcon,
  Maximize2Icon,
  Minimize2Icon,
  MinusIcon,
  PaperclipIcon,
  PencilIcon,
  SendIcon,
  Trash2Icon,
  XIcon,
} from 'lucide-react'
import * as React from 'react'
import { Attachments } from '@/components/ui/attachments'
import { Button } from '@/components/ui/button'
import { DatePicker } from '@/components/ui/date-picker'
import { DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { RichTextEditor } from '@/components/ui/rich-text-editor'
import { SplitButton, SplitButtonAction, SplitButtonMenu } from '@/components/ui/split-button'
import { TagInput } from '@/components/ui/tag-input'
import { TimePicker } from '@/components/ui/time-picker'
import { cn } from '@/lib/utils'

export interface MailDraft {
  to: string[]
  cc: string[]
  bcc: string[]
  subject: string
  /** The message as clean HTML. */
  html: string
  /** The same message as Markdown, for a plain text part. */
  markdown: string
  attachments: File[]
  /** ISO date when the message was scheduled, instead of sent now. */
  sendAt?: string
}

export interface Mail02Labels {
  newMessage: string
  compose: string
  to: string
  cc: string
  bcc: string
  showCcBcc: string
  subject: string
  body: string
  bodyPlaceholder: string
  attach: string
  dropFiles: string
  minimize: string
  maximize: string
  restore: string
  close: string
  discard: string
  send: string
  scheduleSend: string
  tomorrow: string
  monday: string
  pickTime: string
  date: string
  time: string
  schedule: string
  cancel: string
  sent: string
  /** `{date}` is replaced. */
  scheduled: string
  undo: string
  /** `{value}` is replaced. */
  invalidEmail: string
}

export interface Mail02Props extends React.ComponentProps<'section'> {
  /** What the window starts with. */
  defaultDraft?: Partial<Pick<MailDraft, 'to' | 'cc' | 'bcc' | 'subject' | 'html'>>
  /** Called once the few seconds to undo have passed, with `sendAt` when it was scheduled. */
  onSend?: (draft: MailDraft) => void
  /** Called when the draft is thrown away. */
  onDiscard?: () => void
  locale?: string
  labels?: Partial<Mail02Labels>
}

const defaultLabels: Mail02Labels = {
  newMessage: 'New message',
  compose: 'Compose',
  to: 'To',
  cc: 'Cc',
  bcc: 'Bcc',
  showCcBcc: 'Cc Bcc',
  subject: 'Subject',
  body: 'Message',
  bodyPlaceholder: 'Write your message…',
  attach: 'Attach files',
  dropFiles: 'Drop files to attach them',
  minimize: 'Minimize',
  maximize: 'Full screen',
  restore: 'Exit full screen',
  close: 'Save and close',
  discard: 'Discard draft',
  send: 'Send',
  scheduleSend: 'Schedule send',
  tomorrow: 'Tomorrow morning',
  monday: 'Monday morning',
  pickTime: 'Pick date and time',
  date: 'Date',
  time: 'Time',
  schedule: 'Schedule',
  cancel: 'Cancel',
  sent: 'Message sent.',
  scheduled: 'Scheduled for {date}.',
  undo: 'Undo',
  invalidEmail: '{value} is not an email address.',
}

/** Seconds a sent message waits, so Undo can still take it back. */
const UNDO_SECONDS = 5

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** `days` from today at `hour` o'clock, for the scheduling presets. */
const morning = (days: number, hour = 8) => {
  const date = new Date()
  date.setDate(date.getDate() + days)
  date.setHours(hour, 0, 0, 0)
  return date
}

/** Days until the next Monday, a whole week when today is Monday. */
const toMonday = () => (8 - new Date().getDay()) % 7 || 7

type Mode = 'open' | 'minimized' | 'maximized' | 'closed'

const emptyDraft = (
  from?: Partial<Pick<MailDraft, 'to' | 'cc' | 'bcc' | 'subject' | 'html' | 'markdown'>>,
) => ({
  to: from?.to ?? [],
  cc: from?.cc ?? [],
  bcc: from?.bcc ?? [],
  subject: from?.subject ?? '',
  html: from?.html ?? '',
  markdown: from?.markdown ?? '',
})

function IconAction({ label, ...props }: React.ComponentProps<typeof Button> & { label: string }) {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      className="size-8"
      {...props}
    />
  )
}

/**
 * A compose window that floats over the app, like a mail client's: recipient chips for To, Cc
 * and Bcc, a subject, a rich text body with a toolbar over the selection, files by button or by
 * dropping them on the window, and a send button whose menu schedules the message. It folds to
 * its title bar, opens to full screen and closes without losing the draft. A sent message waits
 * a few seconds so Undo can bring it back.
 */
function Mail02({
  defaultDraft,
  onSend,
  onDiscard,
  locale,
  labels: labelsProp,
  className,
  ...props
}: Mail02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const [mode, setMode] = React.useState<Mode>('open')
  const [draft, setDraft] = React.useState(() => emptyDraft(defaultDraft))
  const [files, setFiles] = React.useState<{ id: string; file: File }[]>([])
  const [showCc, setShowCc] = React.useState(
    () => !!defaultDraft?.cc?.length || !!defaultDraft?.bcc?.length,
  )
  const [picking, setPicking] = React.useState(false)
  const [pickDate, setPickDate] = React.useState<Date | null>(null)
  const [pickTime, setPickTime] = React.useState<string | null>('08:00')
  const [dragging, setDragging] = React.useState(false)
  const [pending, setPending] = React.useState<{ draft: MailDraft; text: string } | null>(null)
  // Bumped to remount the editor with new content: it keeps its own text while it lives.
  const [editorKey, setEditorKey] = React.useState(0)
  const timer = React.useRef<number | undefined>(undefined)
  const composeRef = React.useRef<HTMLButtonElement>(null)
  const titleRef = React.useRef<HTMLButtonElement>(null)
  const toRef = React.useRef<HTMLInputElement>(null)
  const fileRef = React.useRef<HTMLInputElement>(null)
  const windowRef = React.useRef<HTMLDivElement>(null)
  const titleId = React.useId()

  React.useEffect(() => () => window.clearTimeout(timer.current), [])

  const when = React.useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      }),
    [locale],
  )

  /** Focus waits a frame: the element may only just be shown. */
  const focusLater = (ref: React.RefObject<HTMLElement | null>) =>
    requestAnimationFrame(() => ref.current?.focus())

  const openWindow = () => {
    setMode('open')
    focusLater(toRef)
  }

  const minimize = () => {
    setMode('minimized')
    focusLater(titleRef)
  }

  const close = () => {
    setMode('closed')
    setPicking(false)
    focusLater(composeRef)
  }

  const reset = () => {
    setDraft(emptyDraft())
    setFiles([])
    setShowCc(false)
    setPicking(false)
    setEditorKey((key) => key + 1)
  }

  const discard = () => {
    reset()
    close()
    onDiscard?.()
  }

  const send = (sendAt?: Date) => {
    if (draft.to.length === 0) return
    const message: MailDraft = {
      ...draft,
      attachments: files.map((f) => f.file),
      ...(sendAt && { sendAt: sendAt.toISOString() }),
    }
    const text = sendAt ? labels.scheduled.replace('{date}', when.format(sendAt)) : labels.sent
    window.clearTimeout(timer.current)
    setPending({ draft: message, text })
    reset()
    close()
    timer.current = window.setTimeout(() => {
      setPending(null)
      onSend?.(message)
    }, UNDO_SECONDS * 1000)
  }

  const undo = () => {
    if (!pending) return
    window.clearTimeout(timer.current)
    const { draft: back } = pending
    setDraft(emptyDraft(back))
    setFiles(back.attachments.map((file, i) => ({ id: `${Date.now()}-${i}`, file })))
    setShowCc(back.cc.length > 0 || back.bcc.length > 0)
    setEditorKey((key) => key + 1)
    setPending(null)
    openWindow()
  }

  const addFiles = (list: FileList | null) => {
    if (!list?.length) return
    const added = [...list].map((file, i) => ({ id: `${Date.now()}-${i}-${file.name}`, file }))
    setFiles((prev) => [...prev, ...added])
  }

  const custom = (() => {
    if (!pickDate || !pickTime) return null
    const [h = 0, m = 0] = pickTime.split(':').map(Number)
    const date = new Date(pickDate)
    date.setHours(h, m, 0, 0)
    return date > new Date() ? date : null
  })()

  const validate = (value: string) =>
    EMAIL.test(value) || labels.invalidEmail.replace('{value}', value)

  const recipients = (field: 'to' | 'cc' | 'bcc', ref?: React.Ref<HTMLInputElement>) => (
    <div className="flex min-h-10 items-center gap-2 border-b px-3">
      <span className="w-8 shrink-0 text-muted-foreground" aria-hidden>
        {labels[field]}
      </span>
      <TagInput
        ref={ref}
        aria-label={labels[field]}
        value={draft[field]}
        onValueChange={(tags) => setDraft((d) => ({ ...d, [field]: tags }))}
        validate={validate}
        transform={(tag) => tag.trim().toLowerCase()}
        className="min-w-0 flex-1 border-0 bg-transparent px-0 shadow-none focus-within:ring-0 dark:bg-transparent"
      />
      {field === 'to' && !showCc && (
        <button
          type="button"
          onClick={() => setShowCc(true)}
          className="shrink-0 rounded-md px-1.5 py-1 text-muted-foreground text-xs outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {labels.showCcBcc}
        </button>
      )}
    </div>
  )

  const maximized = mode === 'maximized'
  const minimized = mode === 'minimized'

  return (
    <section
      data-slot="block-mail-02"
      aria-label={labels.compose}
      className={cn(
        '@container relative isolate h-[40rem] w-full overflow-hidden bg-muted/30 text-sm',
        className,
      )}
      {...props}
    >
      {/* The app behind the window, sketched, so the window reads as floating over something. */}
      <div className="flex h-full flex-col gap-4 p-4">
        <Button ref={composeRef} onClick={openWindow} className="w-fit">
          <PencilIcon aria-hidden />
          {labels.compose}
        </Button>
        <div aria-hidden className="flex flex-col gap-2 opacity-60">
          {[72, 56, 64, 48, 60].map((width) => (
            <div key={width} className="flex items-center gap-3 rounded-lg bg-background p-3">
              <span className="size-8 shrink-0 rounded-full bg-muted" />
              <span className="h-2.5 rounded-full bg-muted" style={{ width: `${width}%` }} />
            </div>
          ))}
        </div>
      </div>

      {maximized && (
        <button
          type="button"
          tabIndex={-1}
          aria-hidden
          onClick={() => setMode('open')}
          className="absolute inset-0 z-10 bg-background/60 backdrop-blur-sm duration-(--duration-normal,200ms) animate-in fade-in-0 motion-reduce:animate-none"
        />
      )}

      {mode !== 'closed' && (
        <div
          ref={windowRef}
          role="dialog"
          aria-labelledby={titleId}
          onKeyDown={(event) => {
            // Keys pressed in a menu portaled out of the window are the menu's own.
            if (!windowRef.current?.contains(event.target as Node)) return
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
              event.preventDefault()
              send()
            } else if (event.key === 'Escape' && !minimized) {
              event.preventDefault()
              maximized ? setMode('open') : minimize()
            }
          }}
          onDragOver={(event) => {
            if (!event.dataTransfer.types.includes('Files')) return
            event.preventDefault()
            setDragging(true)
          }}
          onDragLeave={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false)
          }}
          onDrop={(event) => {
            event.preventDefault()
            setDragging(false)
            addFiles(event.dataTransfer.files)
          }}
          className={cn(
            'absolute right-0 bottom-0 z-20 flex w-full flex-col overflow-hidden rounded-t-xl border bg-background shadow-2xl transition-[width,height,right,bottom,border-radius] duration-(--duration-normal,200ms) ease-(--easing-standard,ease-out) motion-reduce:transition-none',
            minimized && 'h-11 @lg:right-4 @lg:w-72',
            mode === 'open' && 'h-[min(34rem,100%)] @lg:right-4 @lg:w-[32rem]',
            maximized &&
              'h-full rounded-none @lg:right-6 @lg:bottom-6 @lg:h-[calc(100%-3rem)] @lg:w-[calc(100%-3rem)] @lg:rounded-xl',
          )}
        >
          <div className="flex h-11 shrink-0 items-center gap-1 bg-muted pr-1.5 pl-1">
            <button
              ref={titleRef}
              type="button"
              id={titleId}
              aria-expanded={!minimized}
              onClick={() => (minimized ? openWindow() : minimize())}
              className="min-w-0 flex-1 truncate rounded-md px-2 py-1.5 text-left font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              {draft.subject.trim() || labels.newMessage}
            </button>
            {!minimized && (
              <IconAction label={labels.minimize} onClick={minimize}>
                <MinusIcon />
              </IconAction>
            )}
            <IconAction
              label={maximized ? labels.restore : labels.maximize}
              onClick={() => setMode(maximized ? 'open' : 'maximized')}
            >
              {maximized ? <Minimize2Icon /> : <Maximize2Icon />}
            </IconAction>
            <IconAction label={labels.close} onClick={close}>
              <XIcon />
            </IconAction>
          </div>

          <form
            hidden={minimized}
            onSubmit={(event) => {
              event.preventDefault()
              send()
            }}
            className="relative flex min-h-0 flex-1 flex-col"
          >
            {recipients('to', toRef)}
            {showCc && recipients('cc')}
            {showCc && recipients('bcc')}
            <input
              aria-label={labels.subject}
              placeholder={labels.subject}
              value={draft.subject}
              onChange={(event) => setDraft((d) => ({ ...d, subject: event.target.value }))}
              className="h-10 shrink-0 border-b bg-transparent px-3 text-base outline-none placeholder:text-muted-foreground focus-visible:bg-accent/40 md:text-sm"
            />
            <div className="min-h-0 flex-1 overflow-y-auto">
              <RichTextEditor
                key={editorKey}
                aria-label={labels.body}
                placeholder={labels.bodyPlaceholder}
                defaultValue={draft.html}
                onChange={({ html, markdown }) => setDraft((d) => ({ ...d, html, markdown }))}
                className="rounded-none border-0 shadow-none focus-within:ring-0 dark:bg-transparent"
                contentClassName="min-h-40 px-3"
              />
              <Attachments
                items={files}
                onRemove={(id) => setFiles((prev) => prev.filter((f) => f.id !== id))}
                className="px-3 pb-3"
              />
            </div>

            {picking && (
              <fieldset className="flex shrink-0 flex-wrap items-end gap-2 border-t bg-muted/40 p-3 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1">
                <legend className="sr-only">{labels.pickTime}</legend>
                <DatePicker
                  aria-label={labels.date}
                  value={pickDate}
                  onValueChange={setPickDate}
                  min={morning(0, 0)}
                  locale={locale}
                  className="w-40"
                />
                <TimePicker
                  aria-label={labels.time}
                  value={pickTime}
                  onValueChange={setPickTime}
                  locale={locale}
                />
                <div className="ml-auto flex gap-2">
                  <Button type="button" variant="ghost" size="sm" onClick={() => setPicking(false)}>
                    {labels.cancel}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={!custom || draft.to.length === 0}
                    onClick={() => custom && send(custom)}
                  >
                    {labels.schedule}
                  </Button>
                </div>
              </fieldset>
            )}

            <div className="flex shrink-0 items-center gap-1 border-t p-2">
              <SplitButton disabled={draft.to.length === 0}>
                <SplitButtonAction type="submit" aria-keyshortcuts="Control+Enter Meta+Enter">
                  <SendIcon aria-hidden />
                  {labels.send}
                </SplitButtonAction>
                <SplitButtonMenu
                  label={labels.scheduleSend}
                  icon={<CalendarClockIcon aria-hidden />}
                  align="start"
                >
                  <DropdownMenuItem onSelect={() => send(morning(1))}>
                    <span className="flex-1">{labels.tomorrow}</span>
                    <span className="text-muted-foreground text-xs">{when.format(morning(1))}</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => send(morning(toMonday()))}>
                    <span className="flex-1">{labels.monday}</span>
                    <span className="text-muted-foreground text-xs">
                      {when.format(morning(toMonday()))}
                    </span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => setPicking(true)}>
                    {labels.pickTime}
                  </DropdownMenuItem>
                </SplitButtonMenu>
              </SplitButton>
              <IconAction
                type="button"
                label={labels.attach}
                onClick={() => fileRef.current?.click()}
              >
                <PaperclipIcon />
              </IconAction>
              <input
                ref={fileRef}
                type="file"
                multiple
                hidden
                onChange={(event) => {
                  addFiles(event.target.files)
                  event.target.value = ''
                }}
              />
              <IconAction
                type="button"
                label={labels.discard}
                onClick={discard}
                className="ml-auto size-8"
              >
                <Trash2Icon />
              </IconAction>
            </div>

            {dragging && (
              <div className="pointer-events-none absolute inset-2 flex items-center justify-center rounded-lg border-2 border-primary border-dashed bg-background/90 font-medium text-primary">
                {labels.dropFiles}
              </div>
            )}
          </form>
        </div>
      )}

      <div
        role="status"
        className="pointer-events-none absolute bottom-4 left-4 z-30 flex max-w-[calc(100%-2rem)]"
      >
        {pending && (
          <div className="pointer-events-auto flex items-center gap-3 rounded-lg bg-foreground py-2 pr-2 pl-4 text-background shadow-lg motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2">
            <span>{pending.text}</span>
            <Button
              size="sm"
              variant="ghost"
              onClick={undo}
              className="text-background hover:bg-background/15 hover:text-background"
            >
              {labels.undo}
            </Button>
          </div>
        )}
      </div>
    </section>
  )
}

export { Mail02 }
