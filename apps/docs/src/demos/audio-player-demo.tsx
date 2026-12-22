'use client'

import * as React from 'react'
import { AudioPlayer } from '@/components/ui/audio-player'

/** A short chime as a WAV file, made here so the demo needs no recording: a few plucked notes. */
function chime() {
  const rate = 22050
  const notes = [523.25, 659.25, 783.99, 659.25, 880, 783.99, 659.25, 523.25]
  const step = 0.6
  const length = Math.ceil(rate * (notes.length * step + 1))
  const view = new DataView(new ArrayBuffer(44 + length * 2))
  const text = (at: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(at + i, s.charCodeAt(i))
  }
  text(0, 'RIFF')
  view.setUint32(4, 36 + length * 2, true)
  text(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, rate, true)
  view.setUint32(28, rate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  text(36, 'data')
  view.setUint32(40, length * 2, true)
  for (let i = 0; i < length; i++) {
    const t = i / rate
    let sample = 0
    notes.forEach((frequency, n) => {
      const since = t - n * step
      if (since >= 0) sample += Math.sin(2 * Math.PI * frequency * since) * Math.exp(-since * 4)
    })
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sample * 0.4)) * 0x7fff, true)
  }
  return new Blob([view], { type: 'audio/wav' })
}

export default function AudioPlayerDemo() {
  const [src, setSrc] = React.useState<string>()
  React.useEffect(() => {
    const url = URL.createObjectURL(chime())
    setSrc(url)
    return () => URL.revokeObjectURL(url)
  }, [])
  return <AudioPlayer src={src} className="max-w-md" />
}
