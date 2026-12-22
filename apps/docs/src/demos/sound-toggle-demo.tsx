import { play } from '@uiness/sound'
import { Button } from '@/components/ui/button'
import { SoundToggle } from '@/components/ui/sound-toggle'

export default function SoundToggleDemo() {
  return (
    <div className="flex items-center gap-2">
      <SoundToggle />
      <Button variant="outline" onClick={() => play('success')}>
        Play a sound
      </Button>
    </div>
  )
}
