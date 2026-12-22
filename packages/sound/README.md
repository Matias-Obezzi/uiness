<div align="center">

<img src="https://raw.githubusercontent.com/Matias-Obezzi/uiness/main/assets/logo.png" alt="" width="72" height="72" />

</div>

# @uiness/sound

UI sounds synthesized with the Web Audio API: taps, clicks, toggles, success and error, made from oscillators and noise, with no audio files to load. Off until the visitor turns them on. Zero dependencies.

[Documentation](https://uiness.vercel.app/docs/sound) · [Registry](https://uiness.vercel.app/docs/installation) · [GitHub](https://github.com/Matias-Obezzi/uiness)

```bash
pnpm add @uiness/sound
```

## Usage

```ts
import { play, setSoundEnabled } from '@uiness/sound'

setSoundEnabled(true) // from a switch the visitor presses
play('success')
play('tap', { volume: 0.5, pitch: 1.2 })
```

Sounds: `tap`, `click`, `toggle-on`, `toggle-off`, `success`, `error`, `notify`, `pop`, `swipe`, `keypress`, `hover`.

Sounds are **off by default**. `setSoundEnabled` turns them on or off and keeps the choice in localStorage. `setSoundVolume` sets a master volume from 0 to 1. `play` does nothing while sounds are off, on the server, or before the visitor has interacted with the page, when browsers refuse to start audio.

Sound must never be the only feedback: anything it says, the interface also shows.

## Your own sounds

A sound is a list of layers, each an oscillator or filtered noise with a quick rise and a fall:

```ts
import { createSoundscape, play } from '@uiness/sound'

play([{ type: 'square', freq: 988, to: 1319, duration: 0.08, gain: 0.15 }])

const playSound = createSoundscape({
  coin: [
    { type: 'square', freq: 988, duration: 0.06 },
    { type: 'square', freq: 1319, at: 0.06, duration: 0.2 },
  ],
})
playSound('coin')
playSound('tap') // the built-in ones too
```

## React

```tsx
import { SoundProvider, useSound, useSoundEnabled } from '@uiness/sound/react'

function Save() {
  const playSaved = useSound('success')
  return <button onClick={() => save().then(() => playSaved())}>Save</button>
}

function SoundSwitch() {
  const [enabled, setEnabled] = useSoundEnabled()
  return (
    <button aria-pressed={enabled} onClick={() => setEnabled(!enabled)}>
      UI sounds
    </button>
  )
}

// Optional: drive the setting from your own user preferences.
<SoundProvider enabled={user.sounds} volume={0.6}>{app}</SoundProvider>
```

## License

MIT

## With the uiness registry

Prefer components that already follow your theme? uiness is also a registry for the shadcn CLI. Register it once in `components.json`:

```json
{
  "registries": {
    "@uiness": "https://uiness.vercel.app/r/{name}.json"
  }
}
```

Then add the item:

```bash
npx shadcn@latest add @uiness/sound-toggle
```

The `sound-toggle` item installs this package and a button in `components/ui` that turns UI sounds on and off.
