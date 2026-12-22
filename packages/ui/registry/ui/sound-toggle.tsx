'use client'

import { play } from '@uiness/sound'
import { useSoundEnabled } from '@uiness/sound/react'
import { Volume2Icon, VolumeXIcon } from 'lucide-react'
import { Button, type ButtonProps } from '@/components/ui/button'
import { useLabels } from '@/lib/labels'

export interface SoundToggleLabels {
  /** Name of the button, which is pressed while sounds are on. */
  sounds: string
}

export const defaultSoundToggleLabels: SoundToggleLabels = {
  sounds: 'Interface sounds',
}

export interface SoundToggleProps
  extends Omit<ButtonProps, 'onClick' | 'aria-pressed' | 'asChild' | 'variant'> {
  /** The Button variant. Default `ghost`. */
  buttonVariant?: ButtonProps['variant']
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<SoundToggleLabels>
}

/**
 * Turns the interface sounds of `@uiness/sound` on and off for the whole page, and keeps
 * the choice for the next visit. Sounds start off: the visitor opts in here.
 */
function SoundToggle({
  buttonVariant = 'ghost',
  labels: labelsProp,
  size,
  children,
  ...props
}: SoundToggleProps) {
  const labels = useLabels('sound-toggle', defaultSoundToggleLabels, labelsProp)
  const [enabled, setEnabled] = useSoundEnabled()
  const Icon = enabled ? Volume2Icon : VolumeXIcon
  return (
    <Button
      // The name stays the same and aria-pressed says whether it is on, as a toggle should.
      aria-pressed={enabled}
      aria-label={children ? undefined : labels.sounds}
      data-slot="sound-toggle"
      data-state={enabled ? 'on' : 'off'}
      variant={buttonVariant}
      size={size ?? (children ? 'default' : 'icon')}
      onClick={() => {
        setEnabled(!enabled)
        // Turning on answers with a sound, from the press itself, which lets the browser start audio.
        if (!enabled) play('toggle-on')
      }}
      {...props}
    >
      <Icon aria-hidden="true" />
      {children}
    </Button>
  )
}

export { SoundToggle }
