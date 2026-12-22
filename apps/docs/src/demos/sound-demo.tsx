import { play, type SoundName, sounds } from '@uiness/sound'
import { useSoundEnabled } from '@uiness/sound/react'
import { Button } from '@/components/ui/button'
import { SoundToggle } from '@/components/ui/sound-toggle'

const names = Object.keys(sounds) as SoundName[]

export default function SoundDemo() {
  const [enabled] = useSoundEnabled()
  return (
    <div className="flex w-full flex-col items-center gap-4">
      <SoundToggle buttonVariant="outline">Interface sounds</SoundToggle>
      <div className="flex max-w-md flex-wrap justify-center gap-2">
        {names.map((name) => (
          <Button key={name} variant="outline" size="sm" onClick={() => play(name)}>
            {name}
          </Button>
        ))}
      </div>
      <p className="text-center text-muted-foreground text-sm" aria-live="polite">
        {enabled ? 'Press a sound to hear it.' : 'Sounds are off until you turn them on.'}
      </p>
    </div>
  )
}
