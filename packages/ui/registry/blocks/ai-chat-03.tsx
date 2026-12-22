'use client'

import { CaptionsIcon, MicIcon, MicOffIcon, PhoneOffIcon } from 'lucide-react'
import * as React from 'react'
import { VoiceOrb, type VoiceOrbState } from '@/components/ui/voice-orb'
import { cn } from '@/lib/utils'

export interface AiVoiceTurn {
  id: string
  role: 'user' | 'assistant'
  text: string
}

/** What happens next in a voice conversation. Words are appended to the turn of their speaker. */
export interface AiVoiceEvent {
  state?: Exclude<VoiceOrbState, 'idle'>
  /** Loudness from 0 to 1, for the orb while the assistant speaks, or while listening without a microphone. */
  level?: number
  /** Words heard from the person. */
  you?: string
  /** Words the assistant is saying. */
  assistant?: string
}

export type AiVoiceConverse = (session: {
  /** The microphone, or null when it is not allowed or there is none. Muting disables its tracks. */
  microphone: MediaStream | null
  /** Aborted when the person ends the conversation. */
  signal: AbortSignal
}) => AsyncIterable<AiVoiceEvent>

export interface AiChat03Labels {
  title: string
  start: string
  end: string
  mute: string
  captions: string
  idle: string
  listening: string
  thinking: string
  speaking: string
  muted: string
  noMicrophone: string
}

export interface AiChat03Props extends React.ComponentProps<'section'> {
  /** Runs the conversation. The default plays a made up one, for demos. */
  converse?: AiVoiceConverse
  /** Called once the conversation starts, with the microphone if it was allowed. */
  onStart?: (microphone: MediaStream | null) => void
  /** Called when the conversation ends, by the person or by `converse` returning. */
  onEnd?: (transcript: AiVoiceTurn[]) => void
  labels?: Partial<AiChat03Labels>
}

const defaultLabels: AiChat03Labels = {
  title: 'Voice',
  start: 'Start talking',
  end: 'End',
  mute: 'Mute',
  captions: 'Captions',
  idle: 'Press start and say something.',
  listening: 'Listening…',
  thinking: 'Thinking…',
  speaking: 'Speaking…',
  muted: 'Your microphone is off.',
  noMicrophone: 'No microphone, so this plays a sample conversation.',
}

const script = [
  {
    you: 'What should I cook tonight? I have rice, eggs and some spinach.',
    assistant:
      'Fried rice. Wilt the spinach first, push it aside, scramble two eggs, then add the rice and a splash of soy.',
  },
  {
    you: 'How long will that take?',
    assistant: 'About fifteen minutes, or ten if the rice is from yesterday. Cold rice fries best.',
  },
]

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(resolve, ms)
    signal.addEventListener(
      'abort',
      () => {
        window.clearTimeout(timer)
        reject(signal.reason)
      },
      { once: true },
    )
  })

const words = (text: string) => text.match(/\S+\s*/g) ?? []
const loud = () => 0.35 + Math.random() * 0.6

/** A made up conversation at speaking pace. With a microphone the orb follows the real voice while it listens. */
async function* simulate({ microphone, signal }: Parameters<AiVoiceConverse>[0]) {
  for (const turn of script) {
    yield { state: 'listening' as const, level: 0 }
    await sleep(600, signal)
    for (const word of words(turn.you)) {
      await sleep(230, signal)
      yield { you: word, level: microphone ? 0 : loud() }
    }
    yield { state: 'thinking' as const, level: 0 }
    await sleep(1400, signal)
    yield { state: 'speaking' as const }
    for (const word of words(turn.assistant)) {
      await sleep(210, signal)
      yield { assistant: word, level: loud() }
    }
    yield { level: 0 }
    await sleep(500, signal)
  }
  yield { state: 'listening' as const }
  // Waits for the person, as a real assistant would, until they end it.
  await new Promise((resolve) => signal.addEventListener('abort', resolve, { once: true }))
}

const newId = () => Math.random().toString(36).slice(2, 10)

/**
 * A voice conversation around a glowing orb. It asks for the microphone when it starts and, if
 * it gets one, the orb swells with your voice while it listens; without one it plays on with
 * the loudness `converse` sends. The orb draws into a ring while it thinks and ripples while
 * it speaks, with the words as captions under it. Mute and End stay at hand at the bottom.
 */
function AiChat03({
  converse = simulate,
  onStart,
  onEnd,
  labels: labelsProp,
  className,
  ...props
}: AiChat03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const [live, setLive] = React.useState(false)
  const [state, setState] = React.useState<VoiceOrbState>('idle')
  const [level, setLevel] = React.useState(0)
  const [microphone, setMicrophone] = React.useState<MediaStream | null>(null)
  const [noMic, setNoMic] = React.useState(false)
  const [muted, setMuted] = React.useState(false)
  const [captions, setCaptions] = React.useState(true)
  const [turns, setTurns] = React.useState<AiVoiceTurn[]>([])
  const session = React.useRef<{ controller: AbortController; mic: MediaStream | null } | null>(
    null,
  )
  const turnsRef = React.useRef<AiVoiceTurn[]>([])

  const stop = () => {
    const current = session.current
    if (!current) return
    session.current = null
    current.controller.abort()
    for (const track of current.mic?.getTracks() ?? []) track.stop()
    setLive(false)
    setState('idle')
    setLevel(0)
    setMicrophone(null)
    setMuted(false)
    onEnd?.(turnsRef.current)
  }

  // Leaving the page mid conversation lets go of the microphone.
  React.useEffect(
    () => () => {
      const current = session.current
      session.current = null
      current?.controller.abort()
      for (const track of current?.mic?.getTracks() ?? []) track.stop()
    },
    [],
  )

  const start = async () => {
    if (session.current) return
    const controller = new AbortController()
    session.current = { controller, mic: null }
    setLive(true)
    setTurns([])
    turnsRef.current = []
    let mic: MediaStream | null = null
    try {
      mic = (await navigator.mediaDevices?.getUserMedia({ audio: true })) ?? null
    } catch {
      mic = null
    }
    if (controller.signal.aborted) {
      for (const track of mic?.getTracks() ?? []) track.stop()
      return
    }
    session.current.mic = mic
    setMicrophone(mic)
    setNoMic(!mic)
    onStart?.(mic)
    try {
      for await (const event of converse({ microphone: mic, signal: controller.signal })) {
        if (controller.signal.aborted) break
        if (event.state) setState(event.state)
        if (event.level !== undefined) setLevel(event.level)
        for (const role of ['user', 'assistant'] as const) {
          const text = role === 'user' ? event.you : event.assistant
          if (!text) continue
          const prev = turnsRef.current
          const last = prev[prev.length - 1]
          turnsRef.current =
            last?.role === role
              ? [...prev.slice(0, -1), { ...last, text: last.text + text }]
              : [...prev, { id: newId(), role, text }]
        }
        setTurns(turnsRef.current)
      }
    } catch (error) {
      if (!controller.signal.aborted) console.error(error)
    }
    if (session.current?.controller === controller) stop()
  }

  const toggleMute = () => {
    const next = !muted
    for (const track of microphone?.getAudioTracks() ?? []) track.enabled = !next
    setMuted(next)
  }

  const listeningToMic = state === 'listening' && microphone && !muted
  const status = !live
    ? labels.idle
    : muted && state === 'listening'
      ? labels.muted
      : state === 'idle'
        ? labels.listening
        : labels[state]
  const shown = turns.slice(-2)

  return (
    <section
      data-slot="block-ai-chat-03"
      aria-label={labels.title}
      className={cn(
        '@container relative isolate flex h-[40rem] w-full flex-col items-center overflow-hidden bg-background',
        className,
      )}
      {...props}
    >
      {/* A wash of the orb's colors behind it, so the screen feels lit by it. */}
      <div
        aria-hidden
        className={cn(
          '-z-10 absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,color-mix(in_oklab,var(--chart-1)_18%,transparent),transparent_60%)] opacity-0 transition-opacity duration-(--duration-slow,300ms) motion-reduce:transition-none',
          live && 'opacity-100',
        )}
      />
      <header className="flex h-14 w-full shrink-0 items-center justify-between px-4">
        <h2 className="font-medium text-sm">{labels.title}</h2>
        <button
          type="button"
          aria-pressed={captions}
          aria-label={labels.captions}
          title={labels.captions}
          onClick={() => setCaptions((v) => !v)}
          className="relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] flex size-9 items-center justify-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-pressed:bg-accent aria-pressed:text-foreground"
        >
          <CaptionsIcon aria-hidden className="size-4" />
        </button>
      </header>

      <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-center gap-6 px-6">
        <VoiceOrb
          state={state}
          level={level}
          audio={listeningToMic ? microphone : undefined}
          className="size-48 @md:size-64"
        />
        <p role="status" className="text-muted-foreground text-sm">
          {status}
        </p>
        {captions && shown.length > 0 && (
          <div className="flex w-full max-w-xl flex-col gap-2">
            {shown.map((turn, i) => (
              <p
                key={turn.id}
                data-role={turn.role}
                className={cn(
                  'text-balance text-center transition-[color,font-size] duration-(--duration-normal,200ms) motion-reduce:transition-none',
                  i === shown.length - 1
                    ? 'text-foreground text-lg @md:text-xl'
                    : 'line-clamp-2 text-muted-foreground text-sm',
                  turn.role === 'user' && i === shown.length - 1 && 'text-muted-foreground',
                )}
              >
                {words(turn.text).map((word, w) => (
                  <span
                    // biome-ignore lint/suspicious/noArrayIndexKey: words only ever get added at the end
                    key={w}
                    className="fade-in-0 animate-in duration-(--duration-slow,300ms) motion-reduce:animate-none"
                  >
                    {word}
                  </span>
                ))}
              </p>
            ))}
          </div>
        )}
        {live && noMic && <p className="text-muted-foreground text-xs">{labels.noMicrophone}</p>}
      </div>

      <div className="flex shrink-0 items-center justify-center gap-4 pb-8">
        {live ? (
          <>
            <button
              type="button"
              aria-pressed={muted}
              disabled={!microphone}
              onClick={toggleMute}
              className="flex size-14 items-center justify-center rounded-full border bg-card outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50 aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background"
            >
              {muted ? (
                <MicOffIcon aria-hidden className="size-5" />
              ) : (
                <MicIcon aria-hidden className="size-5" />
              )}
              <span className="sr-only">{labels.mute}</span>
            </button>
            <button
              type="button"
              onClick={stop}
              className="flex h-14 items-center gap-2 rounded-full bg-destructive px-6 font-medium text-sm text-white outline-none transition-[filter] hover:brightness-110 focus-visible:ring-[3px] focus-visible:ring-destructive/50"
            >
              <PhoneOffIcon aria-hidden className="size-5" />
              {labels.end}
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => void start()}
            className="flex h-14 items-center gap-2 rounded-full bg-primary px-7 font-medium text-primary-foreground text-sm outline-none transition-[filter] hover:brightness-110 focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <MicIcon aria-hidden className="size-5" />
            {labels.start}
          </button>
        )}
      </div>
    </section>
  )
}

export { AiChat03 }
