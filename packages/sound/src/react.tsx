import { type ReactNode, useCallback, useEffect, useSyncExternalStore } from 'react'
import {
  isSoundEnabled,
  type PlayOptions,
  play,
  type Sound,
  type SoundName,
  setSoundEnabled,
  setSoundVolume,
  subscribeSound,
} from './sound'

/**
 * A function that plays `sound`, built in by name or one of your own. Call it from the
 * handler of the action it goes with: `onClick={() => { save(); playSaved() }}`.
 */
export function useSound(sound: SoundName | Sound, { volume, pitch }: PlayOptions = {}) {
  return useCallback(
    (options?: PlayOptions) => play(sound, { volume, pitch, ...options }),
    [sound, volume, pitch],
  )
}

/** Whether sounds are on, and the setter, kept in step with every other part of the page. */
export function useSoundEnabled() {
  // Off on the server and while hydrating, so the markup matches; the stored choice follows.
  const enabled = useSyncExternalStore(subscribeSound, isSoundEnabled, () => false)
  return [enabled, setSoundEnabled] as const
}

export interface SoundProviderProps {
  /** Turns sounds on or off from your own settings. Leave out to keep the visitor's choice. */
  enabled?: boolean
  /** Master volume, 0 to 1. */
  volume?: number
  children?: ReactNode
}

/** Sets sounds on or off and the master volume for the whole page from props. */
export function SoundProvider({ enabled, volume, children }: SoundProviderProps) {
  useEffect(() => {
    if (enabled !== undefined) setSoundEnabled(enabled)
  }, [enabled])
  useEffect(() => {
    if (volume !== undefined) setSoundVolume(volume)
  }, [volume])
  return <>{children}</>
}
