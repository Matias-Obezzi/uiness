'use client'

import { ArrowUpIcon, CheckIcon, RotateCcwIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export type ContactAnswers = Record<string, string>

export interface ContactQuestion {
  /** The key of the answer in what `onSubmit` receives. */
  id: string
  /** Names the answer in the summary before sending. Default the id. */
  label?: string
  /** What the bot asks. A function gets the answers so far, to use a name given earlier. */
  prompt: string | ((answers: ContactAnswers) => string)
  /** `choice` shows quick replies from `options` and no field. Default `text`. */
  type?: 'text' | 'email' | 'long' | 'choice'
  options?: string[]
  placeholder?: string
  /** Can be skipped with the skip reply. */
  optional?: boolean
}

export interface Contact02Labels {
  /** The bot's name, above its first message. */
  bot: string
  /** Names the conversation for screen readers. */
  log: string
  /** Names the field. */
  answer: string
  send: string
  skip: string
  required: string
  invalidEmail: string
  /** The question before sending, over a summary of the answers. */
  review: string
  submit: string
  pending: string
  /** Shown when `onSubmit` throws without a message of its own. */
  error: string
  /** The bot's last message. `{name}` is replaced with the first answer's first word. */
  done: string
  restart: string
  /** Read while the bot is typing. */
  typing: string
  /** Under the bot's name. */
  online: string
}

export interface Contact02Props
  extends Omit<React.ComponentProps<'section'>, 'title' | 'onSubmit'> {
  /** An optional small line above the heading. Off unless you pass one. */
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  description?: React.ReactNode | null
  /** The questions, one at a time. The default asks for a name, an email, a topic and a message. */
  questions?: ContactQuestion[]
  /** Called with the answers by question id. Return a promise to wait; throw to show an error. */
  onSubmit?: (answers: ContactAnswers) => void | Promise<void>
  /** An image for the bot's avatar. Without one it shows the first letter of its name. */
  avatar?: string
  labels?: Partial<Contact02Labels>
}

const defaultQuestions: ContactQuestion[] = [
  {
    id: 'name',
    label: 'Name',
    prompt: 'Hi there! What should we call you?',
    placeholder: 'Your name',
  },
  {
    id: 'email',
    label: 'Email',
    type: 'email',
    prompt: (a) => `Nice to meet you, ${a.name?.split(' ')[0] ?? 'friend'}. Where can we reply?`,
    placeholder: 'name@company.com',
  },
  {
    id: 'topic',
    label: 'Topic',
    type: 'choice',
    prompt: 'What is it about?',
    options: ['A demo for my team', 'Pricing', 'Support', 'Something else'],
  },
  {
    id: 'message',
    label: 'Message',
    type: 'long',
    prompt: 'Tell us a bit more. A sentence or two is plenty.',
    placeholder: 'Type your message',
    optional: true,
  },
]

const defaultLabels: Contact02Labels = {
  bot: 'Ada from Acme',
  log: 'Conversation',
  answer: 'Your answer',
  send: 'Send',
  skip: 'Skip',
  required: 'I need something here to go on.',
  invalidEmail: 'That does not look like an email address. Try name@company.com.',
  review: 'Here is what I have. Shall I send it?',
  submit: 'Send it',
  pending: 'Sending…',
  error: 'That did not go through. Try again in a moment.',
  done: 'Done! Thanks, {name}. Someone from the team will write back within a day.',
  restart: 'Start over',
  typing: 'Typing',
  online: 'Online',
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

type Message = { id: number; from: 'bot' | 'you'; text: string; tone?: 'error' }

/**
 * A contact form that talks: the bot asks one question at a time, shows a typing indicator
 * before each, and takes the answer as a chat reply, through a field or quick-reply chips.
 * At the end it reads back a summary to send. A friendlier form for a landing page.
 */
function Contact02({
  eyebrow,
  title = 'Say hello',
  description = 'No long form. Answer four quick questions and we will take it from there.',
  questions = defaultQuestions,
  onSubmit = () => wait(900),
  avatar,
  labels: labelsProp,
  className,
  ...props
}: Contact02Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const reduced = useReducedMotion()
  const headingId = React.useId()
  const fieldId = React.useId()
  const nextId = React.useRef(0)
  const message = (from: Message['from'], text: string, tone?: Message['tone']): Message => ({
    id: nextId.current++,
    from,
    text,
    tone,
  })
  const ask = (index: number, answers: ContactAnswers) => {
    const q = questions[index]
    if (!q) return labels.review
    return typeof q.prompt === 'function' ? q.prompt(answers) : q.prompt
  }

  const [messages, setMessages] = React.useState<Message[]>(() => [
    { id: -1, from: 'bot', text: ask(0, {}) },
  ])
  const [step, setStep] = React.useState(0)
  const [answers, setAnswers] = React.useState<ContactAnswers>({})
  const [draft, setDraft] = React.useState('')
  const [typing, setTyping] = React.useState(false)
  const [status, setStatus] = React.useState<'idle' | 'pending' | 'done'>('idle')
  const scroller = React.useRef<HTMLDivElement>(null)
  const field = React.useRef<HTMLInputElement & HTMLTextAreaElement>(null)
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  const question = questions[step]
  const reviewing = step >= questions.length

  React.useEffect(() => () => clearTimeout(timer.current), [])

  // Keeps the newest message in view.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the conversation grows
  React.useEffect(() => {
    const box = scroller.current
    box?.scrollTo?.({ top: box.scrollHeight, behavior: reduced ? 'auto' : 'smooth' })
  }, [messages.length, typing, reduced])

  /** The bot replies after a beat of typing, or at once with reduced motion. */
  const botSays = (text: string, then?: () => void) => {
    const say = () => {
      setTyping(false)
      setMessages((prev) => [...prev, message('bot', text)])
      then?.()
    }
    if (reduced) return say()
    setTyping(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(say, 500 + Math.min(900, text.length * 12))
  }

  const answer = (raw: string) => {
    if (!question || typing) return
    const value = raw.trim()
    const problem =
      !value && !question.optional
        ? labels.required
        : question.type === 'email' && !EMAIL.test(value)
          ? labels.invalidEmail
          : null
    if (problem) {
      setMessages((prev) => [
        ...prev,
        ...(value ? [message('you', value)] : []),
        message('bot', problem, 'error'),
      ])
      return
    }
    const next = { ...answers, [question.id]: value }
    setAnswers(next)
    setDraft('')
    setMessages((prev) => [...prev, message('you', value || labels.skip)])
    setStep(step + 1)
    botSays(ask(step + 1, next), () => requestAnimationFrame(() => field.current?.focus()))
  }

  const send = async () => {
    if (status !== 'idle') return
    setStatus('pending')
    try {
      await onSubmit(answers)
      setStatus('done')
      const name = (answers[questions[0]?.id ?? ''] ?? '').split(' ')[0] ?? ''
      botSays(labels.done.replace('{name}', name))
    } catch (err) {
      setStatus('idle')
      setMessages((prev) => [
        ...prev,
        message('bot', err instanceof Error && err.message ? err.message : labels.error, 'error'),
      ])
    }
  }

  const restart = () => {
    clearTimeout(timer.current)
    setTyping(false)
    setAnswers({})
    setDraft('')
    setStep(0)
    setStatus('idle')
    setMessages([message('bot', ask(0, {}))])
    requestAnimationFrame(() => field.current?.focus())
  }

  const initial = labels.bot.trim().charAt(0).toUpperCase()
  const Avatar = (
    <span
      aria-hidden
      className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary font-semibold text-primary-foreground text-sm"
    >
      {avatar ? <img src={avatar} alt="" className="size-full object-cover" /> : initial}
    </span>
  )

  return (
    <section
      data-slot="block-contact-02"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto grid max-w-5xl gap-10 px-6 py-16 @3xl:py-24 @4xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @4xl:items-center @4xl:gap-16">
        <div>
          {eyebrow != null && (
            <p className="mb-3 text-eyebrow text-muted-foreground uppercase">{eyebrow}</p>
          )}
          <h2 id={headingId} className="text-balance text-title">
            {title}
          </h2>
          {description != null && (
            <p className="mt-4 text-pretty text-lead text-muted-foreground">{description}</p>
          )}
          <ol aria-hidden className="mt-8 flex gap-1.5">
            {questions.map((q, i) => (
              <li
                key={q.id}
                className={cn(
                  'h-1.5 flex-1 rounded-full bg-muted transition-colors duration-(--duration-slow,300ms) motion-reduce:transition-none',
                  i < step && 'bg-primary',
                )}
              />
            ))}
          </ol>
        </div>

        <div
          data-slot="contact-chat"
          className="flex h-[32rem] flex-col overflow-hidden rounded-3xl border bg-card shadow-sm"
        >
          <div className="flex items-center gap-3 border-b px-5 py-3">
            {Avatar}
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-sm">{labels.bot}</p>
              <p className="flex items-center gap-1.5 text-muted-foreground text-xs">
                <span aria-hidden className="size-1.5 rounded-full bg-emerald-500" />
                {labels.online}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              onClick={restart}
              aria-label={labels.restart}
            >
              <RotateCcwIcon aria-hidden />
            </Button>
          </div>

          <div
            ref={scroller}
            role="log"
            aria-label={labels.log}
            aria-live="polite"
            className="flex flex-1 flex-col gap-2 overflow-y-auto overscroll-contain px-5 py-5"
          >
            {messages.map((m) => (
              <div
                key={m.id}
                data-from={m.from}
                className={cn(
                  'max-w-[85%] whitespace-pre-wrap text-pretty rounded-2xl px-3.5 py-2 text-sm duration-(--duration-normal,200ms) animate-in fade-in-0 slide-in-from-bottom-2 motion-reduce:animate-none',
                  m.from === 'bot'
                    ? 'self-start rounded-bl-md bg-muted'
                    : 'self-end rounded-br-md bg-primary text-primary-foreground',
                  m.tone === 'error' && 'bg-destructive/10 text-destructive',
                )}
              >
                {m.text}
              </div>
            ))}
            {reviewing && status !== 'done' && !typing && (
              <dl className="mt-1 grid max-w-[85%] gap-2 self-start rounded-2xl border bg-background p-3.5 text-sm duration-(--duration-normal,200ms) animate-in fade-in-0 motion-reduce:animate-none">
                {questions.map((q) => (
                  <div key={q.id} className="grid gap-0.5">
                    <dt className="text-muted-foreground text-xs">{q.label ?? q.id}</dt>
                    <dd className="break-words">{answers[q.id] || '—'}</dd>
                  </div>
                ))}
              </dl>
            )}
            {typing && (
              <div
                data-slot="contact-typing"
                className="flex items-center gap-1 self-start rounded-2xl rounded-bl-md bg-muted px-3.5 py-3"
              >
                <span className="sr-only">{labels.typing}</span>
                {[0, 150, 300].map((delay) => (
                  <span
                    key={delay}
                    aria-hidden
                    className="size-1.5 animate-bounce rounded-full bg-muted-foreground/70"
                    style={{ animationDelay: `${delay}ms` }}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="border-t p-3">
            {status === 'done' ? (
              <p className="flex items-center justify-center gap-2 py-2 text-muted-foreground text-sm">
                <CheckIcon aria-hidden className="size-4 text-emerald-600 dark:text-emerald-400" />
                <button
                  type="button"
                  onClick={restart}
                  className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] rounded-sm font-medium text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  {labels.restart}
                </button>
              </p>
            ) : reviewing ? (
              <Button
                className="w-full"
                size="lg"
                disabled={typing}
                loading={status === 'pending'}
                onClick={send}
              >
                {status === 'pending' ? labels.pending : labels.submit}
              </Button>
            ) : question?.type === 'choice' ? (
              <div className="flex flex-wrap justify-end gap-2">
                {question.options?.map((option) => (
                  <Button
                    key={option}
                    variant="outline"
                    size="sm"
                    className="rounded-full"
                    disabled={typing}
                    onClick={() => answer(option)}
                  >
                    {option}
                  </Button>
                ))}
              </div>
            ) : (
              <form
                noValidate
                className="flex items-end gap-2"
                onSubmit={(event) => {
                  event.preventDefault()
                  answer(draft)
                }}
              >
                <label htmlFor={fieldId} className="sr-only">
                  {labels.answer}
                </label>
                {question?.type === 'long' ? (
                  <textarea
                    ref={field}
                    id={fieldId}
                    rows={2}
                    value={draft}
                    placeholder={question.placeholder}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={(event) => {
                      // Enter sends, Shift and Enter makes a new line, as in any chat.
                      if (event.key === 'Enter' && !event.shiftKey) {
                        event.preventDefault()
                        answer(draft)
                      }
                    }}
                    className="max-h-32 min-h-10 flex-1 resize-none rounded-xl border border-input bg-transparent px-3 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
                  />
                ) : (
                  <input
                    ref={field}
                    id={fieldId}
                    type={question?.type === 'email' ? 'email' : 'text'}
                    autoComplete={
                      question?.type === 'email' ? 'email' : step === 0 ? 'name' : undefined
                    }
                    value={draft}
                    placeholder={question?.placeholder}
                    onChange={(event) => setDraft(event.target.value)}
                    className="h-10 min-w-0 flex-1 rounded-xl border border-input bg-transparent px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:h-11 md:text-sm dark:bg-input/30"
                  />
                )}
                {question?.optional && !draft.trim() ? (
                  <Button type="submit" variant="outline" className="h-10 pointer-coarse:h-11">
                    {labels.skip}
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    size="icon"
                    aria-label={labels.send}
                    disabled={typing}
                    className="size-10 rounded-xl pointer-coarse:size-11"
                  >
                    <ArrowUpIcon aria-hidden />
                  </Button>
                )}
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export { Contact02 }
