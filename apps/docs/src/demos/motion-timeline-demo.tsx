'use client'

import * as React from 'react'
import { MotionTimeline, type TimelineTrack, valueAt } from '@/components/ui/motion-timeline'

const initial: TimelineTrack[] = [
  {
    id: 'logo-opacity',
    layer: 'Logo',
    property: 'opacity',
    keyframes: [
      { id: 'lo-0', time: 0, value: 0, easing: 'ease-out' },
      { id: 'lo-1', time: 0.6, value: 1 },
    ],
  },
  {
    id: 'logo-x',
    layer: 'Logo',
    property: 'x',
    keyframes: [
      { id: 'lx-0', time: 0, value: -140, easing: 'ease-in-out' },
      { id: 'lx-1', time: 1.2, value: -60, easing: 'step' },
      { id: 'lx-2', time: 2.4, value: 0 },
    ],
  },
  {
    id: 'title-opacity',
    layer: 'Title',
    property: 'opacity',
    keyframes: [
      { id: 'to-0', time: 0.8, value: 0, easing: 'ease-in' },
      { id: 'to-1', time: 1.4, value: 1 },
    ],
  },
  {
    id: 'title-scale',
    layer: 'Title',
    property: 'scale',
    keyframes: [
      { id: 'ts-0', time: 0.8, value: 0.6, easing: 'ease-out' },
      { id: 'ts-1', time: 1.6, value: 1.15, easing: 'ease-in-out' },
      { id: 'ts-2', time: 2.2, value: 1 },
    ],
  },
]

export default function MotionTimelineDemo() {
  const [tracks, setTracks] = React.useState(initial)
  const [time, setTime] = React.useState(0)
  const [playing, setPlaying] = React.useState(false)
  const at = (id: string) => valueAt(tracks.find((t) => t.id === id)?.keyframes ?? [], time)

  return (
    <div className="flex w-full min-w-0 flex-col gap-3">
      <div className="relative flex h-40 items-center justify-center gap-3 overflow-hidden rounded-lg border bg-muted/40">
        <div
          className="size-12 rounded-xl bg-primary"
          style={{ opacity: at('logo-opacity'), transform: `translateX(${at('logo-x')}px)` }}
        />
        <p
          className="font-bold text-2xl tracking-tight"
          style={{ opacity: at('title-opacity'), transform: `scale(${at('title-scale')})` }}
        >
          Hello, motion
        </p>
      </div>
      <MotionTimeline
        tracks={tracks}
        onTracksChange={setTracks}
        time={time}
        onTimeChange={setTime}
        playing={playing}
        onPlayingChange={setPlaying}
        duration={3}
        fps={30}
      />
    </div>
  )
}
