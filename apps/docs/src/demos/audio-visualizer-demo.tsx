import { MicIcon, MicOffIcon, PauseIcon, PlayIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { AudioVisualizer, type AudioVisualizerVariant } from '@/components/ui/audio-visualizer'
import { Button } from '@/components/ui/button'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'

const variants: AudioVisualizerVariant[] = ['bars', 'wave', 'line', 'radial', 'dots']
const RATE = 22050

/** 16-bit mono WAV from rendered audio, so an `<audio>` element can play it. */
function toWav(buffer: AudioBuffer) {
  const samples = buffer.getChannelData(0)
  const view = new DataView(new ArrayBuffer(44 + samples.length * 2))
  const text = (at: number, value: string) => {
    for (let i = 0; i < value.length; i++) view.setUint8(at + i, value.charCodeAt(i))
  }
  text(0, 'RIFF')
  view.setUint32(4, 36 + samples.length * 2, true)
  text(8, 'WAVE')
  text(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, RATE, true)
  view.setUint32(28, RATE * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  text(36, 'data')
  view.setUint32(40, samples.length * 2, true)
  samples.forEach((v, i) => {
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 0x7fff, true)
  })
  return new Blob([view], { type: 'audio/wav' })
}

/** A four-second loop made on the spot, kick, hi-hat, bass and a little arpeggio, so no file ships. */
async function makeBeat() {
  const ctx = new OfflineAudioContext(1, RATE * 4, RATE)
  const noise = ctx.createBuffer(1, RATE / 10, RATE)
  noise.getChannelData(0).forEach((_, i, data) => {
    data[i] = Math.random() * 2 - 1
  })
  const note = (
    type: OscillatorType,
    from: number,
    to: number,
    at: number,
    length: number,
    loud: number,
  ) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(from, at)
    osc.frequency.exponentialRampToValueAtTime(to, at + length)
    gain.gain.setValueAtTime(loud, at)
    // A straight fade keeps the note full for most of its length, so the beat reads loud and clear.
    gain.gain.linearRampToValueAtTime(0, at + length)
    osc.connect(gain).connect(ctx.destination)
    osc.start(at)
    osc.stop(at + length)
  }
  const bass = [55, 55, 65.4, 49]
  const arp = [440, 523.3, 659.3, 784, 659.3, 523.3]
  for (let step = 0; step < 16; step++) {
    const at = step * 0.25
    if (step % 2 === 0) note('sine', 140, 40, at, 0.3, 0.55)
    else {
      const hat = ctx.createBufferSource()
      const filter = ctx.createBiquadFilter()
      const gain = ctx.createGain()
      hat.buffer = noise
      filter.type = 'highpass'
      filter.frequency.value = 6000
      gain.gain.setValueAtTime(0.25, at)
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.08)
      hat.connect(filter).connect(gain).connect(ctx.destination)
      hat.start(at)
    }
    const root = bass[Math.floor(step / 4)] ?? 55
    note('triangle', root, root, at, 0.24, 0.3)
    const tone = arp[step % arp.length] ?? 440
    note('sawtooth', tone, tone, at, 0.2, 0.12)
  }
  return toWav(await ctx.startRendering())
}

export default function AudioVisualizerDemo() {
  const audio = useRef<HTMLAudioElement>(null)
  const [url, setUrl] = useState('')
  const [playing, setPlaying] = useState(false)
  const [variant, setVariant] = useState<AudioVisualizerVariant>('bars')
  const [mic, setMic] = useState<MediaStream | null>(null)
  const [micError, setMicError] = useState(false)

  useEffect(() => {
    let made = ''
    makeBeat().then((blob) => {
      made = URL.createObjectURL(blob)
      setUrl(made)
    })
    return () => URL.revokeObjectURL(made)
  }, [])

  useEffect(() => {
    if (!mic) return
    return () => {
      for (const track of mic.getTracks()) track.stop()
    }
  }, [mic])

  const toggleMic = async () => {
    if (mic) return setMic(null)
    try {
      setMic(await navigator.mediaDevices.getUserMedia({ audio: true }))
      setMicError(false)
      audio.current?.pause()
    } catch {
      setMicError(true)
    }
  }

  return (
    <div className="flex w-full max-w-lg flex-col items-center gap-5">
      {/* biome-ignore lint/a11y/useMediaCaption: a generated beat has no words */}
      <audio
        ref={audio}
        src={url || undefined}
        loop
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <AudioVisualizer
        source={mic ?? audio}
        variant={variant}
        barCount={variant === 'radial' ? 64 : 40}
        className={variant === 'radial' ? 'h-56' : 'h-40'}
      >
        {variant === 'radial' && (
          <img src="/img/gallery-2.png" alt="" className="size-full object-cover" />
        )}
      </AudioVisualizer>
      <SegmentedControl
        aria-label="Style"
        value={variant}
        onValueChange={(value) => setVariant(value as AudioVisualizerVariant)}
      >
        {variants.map((name) => (
          <SegmentedControlItem key={name} value={name} className="capitalize">
            {name}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button
          type="button"
          disabled={!url || !!mic}
          onClick={() => {
            const el = audio.current
            if (!el) return
            if (el.paused) void el.play()
            else el.pause()
          }}
        >
          {playing ? <PauseIcon aria-hidden /> : <PlayIcon aria-hidden />}
          {playing ? 'Pause beat' : 'Play beat'}
        </Button>
        <Button type="button" variant="outline" aria-pressed={!!mic} onClick={toggleMic}>
          {mic ? <MicOffIcon aria-hidden /> : <MicIcon aria-hidden />}
          {mic ? 'Stop microphone' : 'Use microphone'}
        </Button>
      </div>
      {micError && (
        <p role="alert" className="text-muted-foreground text-sm">
          The microphone is not available.
        </p>
      )}
    </div>
  )
}
