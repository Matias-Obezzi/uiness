'use client'

import * as React from 'react'
import { KbdGroup, parseShortcut, useIsMac } from '@/components/ui/kbd'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface ShortcutRecorderLabels {
  /** Shown while the field is empty and not focused. */
  placeholder: string
  /** Shown while the field is focused and listening. */
  recording: string
  /** Shown, and read out, when the keys pressed are in `reserved`. */
  taken: string
}

export const defaultShortcutRecorderLabels: ShortcutRecorderLabels = {
  placeholder: 'Record a shortcut',
  recording: 'Press a key combination',
  taken: 'That shortcut is already taken',
}

export interface ShortcutRecorderProps
  extends Omit<React.ComponentProps<'div'>, 'defaultValue' | 'onChange'> {
  /** Controlled shortcut, like "mod+shift+k". An empty string means none. */
  value?: string
  /** Starting shortcut when uncontrolled. */
  defaultValue?: string
  /** Called with the shortcut in the form `KbdGroup` reads, or "" when cleared. */
  onValueChange?: (value: string) => void
  /** Shortcuts already in use. Pressing one shows a message and keeps the old value. */
  reserved?: string[]
  disabled?: boolean
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<ShortcutRecorderLabels>
}

const MODIFIER_KEYS = new Set(['Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'OS', 'CapsLock'])
const NAMED: Record<string, string> = {
  ' ': 'space',
  '+': 'plus',
  arrowup: 'up',
  arrowdown: 'down',
  arrowleft: 'left',
  arrowright: 'right',
  escape: 'esc',
}

/** The held modifiers in a fixed order, so the same keys always make the same string. */
function modifiersOf(e: React.KeyboardEvent, mac: boolean) {
  const mods: string[] = []
  if (mac ? e.metaKey : e.ctrlKey) mods.push('mod')
  if (mac && e.ctrlKey) mods.push('ctrl')
  if (!mac && e.metaKey) mods.push('meta')
  if (e.altKey) mods.push('alt')
  if (e.shiftKey) mods.push('shift')
  return mods
}

/**
 * The name of the key pressed. Shift and Option change what a key types ("!" for 1, "˚" for K),
 * so letters and digits fall back to the physical key when the typed one is not plain.
 */
function keyName(e: React.KeyboardEvent) {
  const key = e.key.toLowerCase()
  if (/^[a-z0-9]$/.test(key)) return key
  const physical = /^(?:Key|Digit)([A-Z0-9])$/.exec(e.code)
  if (physical?.[1]) return physical[1].toLowerCase()
  if (key === 'dead' || key === 'unidentified' || key === 'process') return null
  return NAMED[key] ?? key
}

/** Same keys, whatever order they were written in. */
function sameShortcut(a: string, b: string) {
  const keys = (s: string) => parseShortcut(s.toLowerCase()).sort().join('+')
  return keys(a) === keys(b)
}

/**
 * A field that records a key combination. Focus it and press the keys: the modifiers show as
 * they are held, and the first other key completes the shortcut. Escape leaves without a
 * change, Backspace clears, and Tab always moves on, so the keyboard is never trapped.
 */
function ShortcutRecorder({
  value: valueProp,
  defaultValue = '',
  onValueChange,
  reserved,
  disabled,
  labels: labelsProp,
  className,
  onKeyDown,
  onKeyUp,
  onFocus,
  onBlur,
  'aria-describedby': describedBy,
  ...props
}: ShortcutRecorderProps) {
  const labels = useLabels('shortcut-recorder', defaultShortcutRecorderLabels, labelsProp)
  const mac = useIsMac()
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue)
  const value = valueProp ?? uncontrolled
  const [held, setHeld] = React.useState('')
  const [taken, setTaken] = React.useState(false)
  const [focused, setFocused] = React.useState(false)
  const messageId = React.useId()

  const commit = (next: string) => {
    if (valueProp === undefined) setUncontrolled(next)
    if (next !== value) onValueChange?.(next)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e)
    if (e.defaultPrevented || disabled || e.key === 'Tab') return
    e.preventDefault()
    const mods = modifiersOf(e, mac)
    setTaken(false)
    if (MODIFIER_KEYS.has(e.key)) {
      setHeld(mods.join('+'))
      return
    }
    setHeld('')
    if (!mods.length && e.key === 'Escape') {
      e.currentTarget.blur()
      return
    }
    if (!mods.length && (e.key === 'Backspace' || e.key === 'Delete')) {
      commit('')
      return
    }
    const key = keyName(e)
    if (!key) return
    const shortcut = [...mods, key].join('+')
    if (reserved?.some((r) => sameShortcut(r, shortcut))) setTaken(true)
    else commit(shortcut)
  }

  const shown = held || value

  return (
    <div data-slot="shortcut-recorder" className="grid gap-1.5">
      {/* biome-ignore lint/a11y/useSemanticElements: an input would take the typing as text; this one only listens for keys */}
      <div
        role="textbox"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled || undefined}
        aria-invalid={taken || undefined}
        aria-describedby={[describedBy, taken && messageId].filter(Boolean).join(' ') || undefined}
        data-slot="shortcut-recorder-field"
        data-recording={focused ? '' : undefined}
        onKeyDown={handleKeyDown}
        onKeyUp={(e) => {
          onKeyUp?.(e)
          // Only while nothing was recorded yet, so letting go after a shortcut keeps it shown.
          if (held) setHeld(modifiersOf(e, mac).join('+'))
        }}
        onFocus={(e) => {
          onFocus?.(e)
          setFocused(true)
        }}
        onBlur={(e) => {
          onBlur?.(e)
          setFocused(false)
          setHeld('')
          setTaken(false)
        }}
        className={cn(
          'flex h-9 pointer-coarse:h-11 w-56 min-w-0 cursor-default items-center rounded-lg border border-input bg-transparent px-3 text-sm shadow-xs outline-none transition-[color,box-shadow] dark:bg-input/30',
          // Any focus, a click too, means it is listening, so the ring shows for both.
          'focus:border-ring focus:ring-[3px] focus:ring-ring/50',
          'aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40',
          'aria-disabled:cursor-not-allowed aria-disabled:opacity-50',
          className,
        )}
        {...props}
      >
        {shown ? (
          <KbdGroup keys={shown} />
        ) : (
          <span className="truncate text-muted-foreground">
            {focused ? labels.recording : labels.placeholder}
          </span>
        )}
      </div>
      <p
        id={messageId}
        aria-live="polite"
        data-slot="shortcut-recorder-message"
        className="text-destructive text-sm empty:hidden"
      >
        {taken ? labels.taken : null}
      </p>
    </div>
  )
}

export { ShortcutRecorder }
