# @uiness/sound

## 0.1.0

### Minor Changes

- 8783230: Initial release: UI sounds synthesized with the Web Audio API, no audio files. `play('tap')` plays one of eleven built-in sounds (`tap`, `click`, `toggle-on`, `toggle-off`, `success`, `error`, `notify`, `pop`, `swipe`, `keypress`, `hover`) with an optional `volume` and `pitch`, or a sound of your own made of oscillator and noise layers; `createSoundscape` names your own next to the built-in ones. Sounds are off until the visitor turns them on with `setSoundEnabled`, a choice kept in localStorage, with a master volume from `setSoundVolume`. The audio context is made on the first sound after the visitor has interacted with the page, and nothing runs on the server. `@uiness/sound/react` adds `useSound`, `useSoundEnabled` and `<SoundProvider enabled volume>`.
