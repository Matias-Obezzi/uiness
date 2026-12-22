import { useEffect, useState } from 'react'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { VoiceOrb, type VoiceOrbState } from '@/components/ui/voice-orb'

const states: VoiceOrbState[] = ['idle', 'listening', 'thinking', 'speaking']

export default function VoiceOrbDemo() {
  const [state, setState] = useState<VoiceOrbState>('listening')
  const [level, setLevel] = useState(0)

  // A made-up voice: loudness that rises and falls like syllables.
  useEffect(() => {
    if (state !== 'listening' && state !== 'speaking') return
    const timer = window.setInterval(() => {
      setLevel(Math.random() < 0.25 ? 0.05 : 0.3 + Math.random() * 0.7)
    }, 140)
    return () => window.clearInterval(timer)
  }, [state])

  return (
    <div className="flex flex-col items-center gap-6">
      <VoiceOrb state={state} level={level} className="size-48" />
      <SegmentedControl
        aria-label="Orb state"
        value={state}
        onValueChange={(value) => setState(value as VoiceOrbState)}
      >
        {states.map((name) => (
          <SegmentedControlItem key={name} value={name} className="capitalize">
            {name}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
    </div>
  )
}
