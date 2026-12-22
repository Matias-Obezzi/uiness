'use client'

import {
  ChevronLeftIcon,
  ChevronRightIcon,
  InfoIcon,
  PinIcon,
  PinOffIcon,
  XIcon,
} from 'lucide-react'
import * as React from 'react'
import { Attachments } from '@/components/ui/attachments'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  type ChatAttachment,
  ChatAttachments,
  ChatBubble,
  ChatComposer,
  ChatDaySeparator,
  type ChatDraft,
  type ChatMessage,
  ChatMessageGroup,
  ChatMessages,
  ChatSeenBy,
  type ChatUser,
  formatChatDay,
  groupChatMessages,
} from '@/components/ui/chat-thread'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export interface DirectContact extends ChatUser {
  /** "Active now", "Away", under the name. */
  status?: string
}

export interface DirectMessage
  extends Pick<ChatMessage, 'id' | 'authorId' | 'text' | 'createdAt' | 'attachments'> {
  pinned?: boolean
  /** The contact has read it. Shown under the last one. */
  seen?: boolean
}

export interface Chat05Labels {
  details: string
  closeDetails: string
  media: string
  files: string
  pinned: string
  pinnedOf: (index: number, total: number) => string
  pin: string
  unpin: string
  jump: string
  noMedia: string
  noFiles: string
  noPinned: string
  previous: string
  next: string
  you: string
  message: (name: string) => string
}

export interface Chat05Props extends React.ComponentProps<'section'> {
  contact?: DirectContact
  /** You. */
  me?: ChatUser
  /** Oldest first. Read once, on mount. */
  messages?: DirectMessage[]
  /** Called with what you wrote. The message joins the chat first, images in the gallery. */
  onSend?: (draft: ChatDraft) => void
  onPinChange?: (messageId: string, pinned: boolean) => void
  locale?: string
  labels?: Partial<Chat05Labels>
}

const defaultLabels: Chat05Labels = {
  details: 'Details',
  closeDetails: 'Close details',
  media: 'Media',
  files: 'Files',
  pinned: 'Pinned',
  pinnedOf: (index: number, total: number) =>
    total > 1 ? `Pinned message ${index} of ${total}` : 'Pinned message',
  pin: 'Pin',
  unpin: 'Unpin',
  jump: 'Go to message',
  noMedia: 'Photos you share show up here.',
  noFiles: 'Files you share show up here.',
  noPinned: 'Pin a message to keep it close.',
  previous: 'Previous',
  next: 'Next',
  you: 'You',
  message: (name: string) => `Message ${name}`,
}

const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString()

const defaultContact: DirectContact = {
  id: 'iris',
  name: 'Iris Novak',
  avatar: '/img/gallery-3.png',
  status: 'Active now',
}

const defaultMe: ChatUser = { id: 'me', name: 'Sam Rivera' }

const makeMessages = (): DirectMessage[] => [
  {
    id: 'd1',
    authorId: 'iris',
    text: 'Here are the venue options for the offsite.',
    createdAt: ago(60 * 27),
    attachments: [
      { id: 'a1', name: 'lake-house.png', kind: 'image', url: '/img/gallery-1.png' },
      { id: 'a2', name: 'farm.png', kind: 'image', url: '/img/gallery-2.png' },
    ],
  },
  {
    id: 'd2',
    authorId: 'iris',
    text: 'Budget is 12k all in, flights included.',
    createdAt: ago(60 * 27 - 1),
    pinned: true,
  },
  {
    id: 'd3',
    authorId: 'me',
    text: 'The lake house looks perfect for workshops.',
    createdAt: ago(60 * 26),
  },
  {
    id: 'd4',
    authorId: 'iris',
    text: 'Agreed. The contract is attached, can you sign by Friday?',
    createdAt: ago(55),
    attachments: [
      { id: 'a3', name: 'venue-contract.pdf', type: 'application/pdf', size: 248_000, url: '#' },
    ],
    pinned: true,
  },
  {
    id: 'd5',
    authorId: 'me',
    text: 'Signed and sent back. And a sneak peek of the slides:',
    createdAt: ago(20),
    attachments: [{ id: 'a4', name: 'slides-cover.png', kind: 'image', url: '/img/gallery-4.png' }],
  },
  { id: 'd6', authorId: 'me', text: 'Talk tomorrow?', createdAt: ago(19), seen: true },
]

const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase()

const isImage = (a: ChatAttachment) =>
  (a.kind ?? (a.type?.startsWith('image/') ? 'image' : 'file')) === 'image'

/**
 * A quiet one to one chat. Pinned messages ride in a bar under the header: tap it to jump to the
 * message, and again for the one before. The details panel holds every photo shared, which
 * opens full size and steps through with the arrow keys, the files, and the pins. Sent photos
 * land in the gallery straight away.
 */
function Chat05({
  contact = defaultContact,
  me = defaultMe,
  messages: messagesProp,
  onSend,
  onPinChange,
  locale,
  labels: labelsProp,
  className,
  ...props
}: Chat05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const reduced = useReducedMotion()
  const [messages, setMessages] = React.useState(() => messagesProp ?? makeMessages())
  // null follows the container: open when wide, closed when narrow.
  const [panel, setPanel] = React.useState<boolean | null>(null)
  const [tab, setTab] = React.useState('media')
  const [pinIndex, setPinIndex] = React.useState(0)
  const [flash, setFlash] = React.useState<string | null>(null)
  const [viewer, setViewer] = React.useState<number | null>(null)
  const asideRef = React.useRef<HTMLElement>(null)
  const urls = React.useRef<string[]>([])
  const flashTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  const baseId = React.useId()

  React.useEffect(
    () => () => {
      clearTimeout(flashTimer.current)
      for (const url of urls.current) URL.revokeObjectURL(url)
    },
    [],
  )

  const time = React.useMemo(
    () => new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }),
    [locale],
  )
  const pins = messages.filter((m) => m.pinned).reverse()
  const pin = pins[Math.min(pinIndex, pins.length - 1)]
  const media = messages.flatMap((m) => (m.attachments ?? []).filter(isImage))
  const files = messages.flatMap((m) => (m.attachments ?? []).filter((a) => !isImage(a)))
  const lastSeen = [...messages].reverse().find((m) => m.authorId === me.id && m.seen)?.id
  const shown = viewer === null ? undefined : media[viewer]

  const jump = (id: string) => {
    const el = document.getElementById(`${baseId}-${id}`)
    // Scroll the log only: scrollIntoView would move the page around the block too.
    const log = el?.closest('[data-slot=chat-messages]')?.firstElementChild
    if (el && log) {
      const box = el.getBoundingClientRect()
      const view = log.getBoundingClientRect()
      log.scrollBy?.({
        top: box.top - view.top - (view.height - box.height) / 2,
        behavior: reduced ? 'auto' : 'smooth',
      })
    }
    el?.focus({ preventScroll: true })
    setFlash(id)
    clearTimeout(flashTimer.current)
    flashTimer.current = setTimeout(() => setFlash(null), 1600)
  }

  const togglePin = (id: string) => {
    const next = !messages.find((m) => m.id === id)?.pinned
    setMessages((list) => list.map((m) => (m.id === id ? { ...m, pinned: next } : m)))
    setPinIndex(0)
    onPinChange?.(id, next)
  }

  const send = (draft: ChatDraft) => {
    const attachments = draft.files.map((file, i): ChatAttachment => {
      const url = URL.createObjectURL(file)
      urls.current.push(url)
      return { id: `${Date.now()}-${i}`, name: file.name, type: file.type, size: file.size, url }
    })
    setMessages((list) => [
      ...list,
      {
        id: `sent-${Date.now()}`,
        authorId: me.id,
        text: draft.text || undefined,
        createdAt: new Date().toISOString(),
        attachments: attachments.length ? attachments : undefined,
      },
    ])
    onSend?.(draft)
  }

  return (
    <section
      data-slot="block-chat-05"
      aria-label={contact.name}
      className={cn(
        '@container relative flex h-[40rem] w-full overflow-hidden bg-background text-sm',
        className,
      )}
      {...props}
    >
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center gap-3 border-b px-4">
          <Avatar aria-hidden className="size-10">
            {contact.avatar ? <AvatarImage src={contact.avatar} alt="" /> : null}
            <AvatarFallback>{initials(contact.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <h2 id={`${baseId}-title`} className="truncate font-semibold text-base">
              {contact.name}
            </h2>
            {contact.status && (
              <p className="truncate text-muted-foreground text-xs">{contact.status}</p>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label={labels.details}
            title={labels.details}
            aria-expanded={panel ?? undefined}
            aria-controls={`${baseId}-details`}
            onClick={() => setPanel(asideRef.current?.offsetParent === null)}
          >
            <InfoIcon />
          </Button>
        </header>
        {pin && (
          <button
            type="button"
            onClick={() => {
              jump(pin.id)
              setPinIndex((i) => (i + 1) % pins.length)
            }}
            className="flex shrink-0 items-center gap-3 border-b bg-muted/40 px-4 py-2 text-left outline-none transition-colors hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
          >
            <span aria-hidden className="flex h-8 flex-col gap-0.5">
              {pins.slice(0, 4).map((p) => (
                <span
                  key={p.id}
                  className={cn(
                    'w-0.5 flex-1 rounded-full',
                    p === pin ? 'bg-primary' : 'bg-border',
                  )}
                />
              ))}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-medium text-primary text-xs">
                {labels.pinnedOf(pins.length - pins.indexOf(pin), pins.length)}
              </span>
              <span className="block truncate">{pin.text ?? pin.attachments?.[0]?.name}</span>
            </span>
            <PinIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          </button>
        )}
        <ChatMessages aria-labelledby={`${baseId}-title`}>
          {groupChatMessages(messages).map((row) => {
            if (row.type === 'day') {
              const label = formatChatDay(row.date, locale)
              return (
                <ChatDaySeparator key={row.key} role="separator" aria-label={label}>
                  {label}
                </ChatDaySeparator>
              )
            }
            const self = row.authorId === me.id
            const first = new Date(row.messages[0]?.createdAt ?? 0)
            return (
              <ChatMessageGroup
                key={row.key}
                self={self}
                author={contact}
                showName={false}
                meta={<time dateTime={first.toISOString()}>{time.format(first)}</time>}
              >
                {(row.messages as DirectMessage[]).map((m, index, list) => (
                  <div
                    key={m.id}
                    id={`${baseId}-${m.id}`}
                    tabIndex={-1}
                    data-slot="chat-message"
                    className={cn(
                      'group/message flex max-w-full flex-col gap-1 rounded-2xl outline-none transition-shadow duration-(--duration-slow,400ms)',
                      self ? 'items-end' : 'items-start',
                      flash === m.id && 'ring-4 ring-primary/30',
                    )}
                  >
                    <div
                      className={cn(
                        'flex max-w-full items-center gap-1',
                        self && 'flex-row-reverse',
                      )}
                    >
                      <div
                        className={cn(
                          'flex min-w-0 flex-col gap-1',
                          self ? 'items-end' : 'items-start',
                        )}
                      >
                        <span className="sr-only">{self ? labels.you : contact.name}: </span>
                        {m.attachments?.length ? (
                          <ChatAttachments
                            attachments={m.attachments}
                            self={self}
                            locale={locale}
                          />
                        ) : null}
                        {m.text ? (
                          <ChatBubble
                            self={self}
                            position={
                              list.length === 1
                                ? 'single'
                                : index === 0
                                  ? 'first'
                                  : index === list.length - 1
                                    ? 'last'
                                    : 'middle'
                            }
                          >
                            {m.pinned && (
                              <PinIcon
                                role="img"
                                aria-label={labels.pinned}
                                className="mr-1.5 inline size-3 -translate-y-px opacity-70"
                              />
                            )}
                            {m.text}
                          </ChatBubble>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        aria-label={m.pinned ? labels.unpin : labels.pin}
                        title={m.pinned ? labels.unpin : labels.pin}
                        aria-pressed={!!m.pinned}
                        onClick={() => togglePin(m.id)}
                        className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground opacity-0 outline-none transition-opacity hover:bg-accent hover:text-foreground focus-visible:opacity-100 focus-visible:ring-[3px] focus-visible:ring-ring/50 group-hover/message:opacity-100 pointer-coarse:opacity-100"
                      >
                        {m.pinned ? (
                          <PinOffIcon aria-hidden className="size-4" />
                        ) : (
                          <PinIcon aria-hidden className="size-4" />
                        )}
                      </button>
                    </div>
                    {m.id === lastSeen && <ChatSeenBy users={[contact]} locale={locale} />}
                  </div>
                ))}
              </ChatMessageGroup>
            )
          })}
        </ChatMessages>
        <ChatComposer
          onSend={send}
          placeholder={labels.message(contact.name.split(/\s+/)[0] ?? contact.name)}
          className="border-t"
        />
      </div>

      <aside
        ref={asideRef}
        id={`${baseId}-details`}
        aria-label={labels.details}
        className={cn(
          'absolute inset-0 z-10 w-full shrink-0 flex-col overflow-y-auto bg-background @4xl:static @4xl:w-80 @4xl:border-l',
          panel === null ? 'hidden @4xl:flex' : panel ? 'flex' : 'hidden',
        )}
      >
        <div className="relative flex flex-col items-center gap-2 border-b px-4 pt-6 pb-4 text-center">
          <Button
            variant="ghost"
            size="icon"
            aria-label={labels.closeDetails}
            title={labels.closeDetails}
            onClick={() => setPanel(false)}
            className="absolute top-2 right-2"
          >
            <XIcon />
          </Button>
          <Avatar aria-hidden className="size-20">
            {contact.avatar ? <AvatarImage src={contact.avatar} alt="" /> : null}
            <AvatarFallback className="text-xl">{initials(contact.name)}</AvatarFallback>
          </Avatar>
          <p className="font-semibold text-base">{contact.name}</p>
          {contact.status && <p className="text-muted-foreground text-xs">{contact.status}</p>}
        </div>
        <Tabs value={tab} onValueChange={setTab} className="p-3">
          <TabsList className="w-full">
            <TabsTrigger value="media">
              {labels.media}{' '}
              <span className="text-muted-foreground tabular-nums">{media.length}</span>
            </TabsTrigger>
            <TabsTrigger value="files">
              {labels.files}{' '}
              <span className="text-muted-foreground tabular-nums">{files.length}</span>
            </TabsTrigger>
            <TabsTrigger value="pinned">
              {labels.pinned}{' '}
              <span className="text-muted-foreground tabular-nums">{pins.length}</span>
            </TabsTrigger>
          </TabsList>
          <TabsContent value="media">
            {media.length ? (
              <ul className="grid grid-cols-3 gap-1">
                {media.map((a, i) => (
                  <li key={a.id}>
                    <button
                      type="button"
                      aria-label={a.name}
                      onClick={() => setViewer(i)}
                      className="block aspect-square w-full overflow-hidden rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                      <img
                        src={a.url}
                        alt=""
                        className="size-full object-cover transition-transform duration-(--duration-normal,200ms) hover:scale-105 motion-reduce:hover:scale-100"
                      />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-8 text-center text-muted-foreground">{labels.noMedia}</p>
            )}
          </TabsContent>
          <TabsContent value="files">
            {files.length ? (
              <Attachments
                items={files.map((a) => ({
                  id: a.id,
                  name: a.name,
                  size: a.size,
                  type: a.type,
                  url: a.url,
                }))}
                className="flex-col items-stretch"
              />
            ) : (
              <p className="py-8 text-center text-muted-foreground">{labels.noFiles}</p>
            )}
          </TabsContent>
          <TabsContent value="pinned">
            {pins.length ? (
              <ul className="flex flex-col gap-2">
                {pins.map((p) => (
                  <li key={p.id} className="flex items-start gap-2 rounded-lg border p-2.5">
                    <button
                      type="button"
                      aria-label={`${labels.jump}: ${p.text ?? p.attachments?.[0]?.name ?? ''}`}
                      onClick={() => {
                        if (
                          asideRef.current &&
                          getComputedStyle(asideRef.current).position === 'absolute'
                        )
                          setPanel(false)
                        jump(p.id)
                      }}
                      className="min-w-0 flex-1 rounded text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                      <span className="block text-muted-foreground text-xs">
                        {p.authorId === me.id ? labels.you : contact.name} ·{' '}
                        {time.format(new Date(p.createdAt))}
                      </span>
                      <span className="line-clamp-2">{p.text ?? p.attachments?.[0]?.name}</span>
                    </button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={labels.unpin}
                      title={labels.unpin}
                      onClick={() => togglePin(p.id)}
                      className="-my-1 size-8"
                    >
                      <PinOffIcon />
                    </Button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="py-8 text-center text-muted-foreground">{labels.noPinned}</p>
            )}
          </TabsContent>
        </Tabs>
      </aside>

      <Dialog open={!!shown} onOpenChange={(open) => !open && setViewer(null)}>
        <DialogContent
          className="max-w-3xl gap-3 p-3 sm:max-w-3xl"
          onKeyDown={(event) => {
            if (viewer === null || media.length < 2) return
            if (event.key === 'ArrowRight') setViewer((viewer + 1) % media.length)
            if (event.key === 'ArrowLeft') setViewer((viewer - 1 + media.length) % media.length)
          }}
        >
          <DialogTitle className="pr-8 text-sm">
            {shown?.name}{' '}
            <span className="font-normal text-muted-foreground">
              {(viewer ?? 0) + 1} / {media.length}
            </span>
          </DialogTitle>
          {shown && (
            <img
              src={shown.url}
              alt={shown.name}
              className="max-h-[70dvh] w-full rounded-lg object-contain"
            />
          )}
          {media.length > 1 && (
            <div className="flex justify-center gap-2">
              <Button
                variant="outline"
                size="icon"
                aria-label={labels.previous}
                title={labels.previous}
                onClick={() => setViewer(((viewer ?? 0) - 1 + media.length) % media.length)}
              >
                <ChevronLeftIcon />
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label={labels.next}
                title={labels.next}
                onClick={() => setViewer(((viewer ?? 0) + 1) % media.length)}
              >
                <ChevronRightIcon />
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}

export { Chat05 }
