'use client'

import * as React from 'react'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

/* -------------------------------------------------------------------------------------------------
 * Pattern parsing
 * -----------------------------------------------------------------------------------------------*/

/** What each pattern character accepts. Any other character in the pattern is shown as is. */
export const defaultMaskTokens: Record<string, RegExp> = {
  '9': /\d/,
  a: /[A-Za-z]/,
  '*': /[A-Za-z0-9]/,
}

/** One slot per pattern character: a token that takes one typed character, or a fixed literal. */
type Slot = { token: RegExp } | { literal: string }

function toSlots(pattern: string, tokens: Record<string, RegExp>): Slot[] {
  return [...pattern].map((ch) => (tokens[ch] ? { token: tokens[ch] } : { literal: ch }))
}

/**
 * Pull the raw characters out of `input` and count how many came before `caret`. With
 * `literals`, a character that sits where the pattern has the same literal is taken as that
 * literal, so a pasted "(555) 123-4567" reads the same as "5551234567".
 */
function parse(input: string, slots: Slot[], literals: boolean, caret = 0) {
  let raw = ''
  let before = 0
  let at = 0
  for (let i = 0; i < input.length && at < slots.length; i++) {
    const ch = input[i] ?? ''
    let slot = slots[at]
    while (slot && 'literal' in slot) {
      if (literals && ch === slot.literal) break
      slot = slots[++at]
    }
    if (!slot) break
    if ('literal' in slot) {
      at++
      continue
    }
    if (!slot.token.test(ch)) continue
    raw += ch
    if (i < caret) before++
    at++
  }
  return { raw, before }
}

/** The raw characters laid into the pattern. Literals show only once a character follows them. */
function format(raw: string, slots: Slot[]) {
  let out = ''
  let used = 0
  for (const slot of slots) {
    if (used === raw.length) break
    if ('literal' in slot) out += slot.literal
    else out += raw[used++]
  }
  return out
}

/** Where the caret goes after `count` raw characters in the formatted text. */
function caretAt(count: number, slots: Slot[], text: string, skipLiterals: boolean) {
  let pos = 0
  let seen = 0
  while (pos < text.length && seen < count) {
    if ('token' in (slots[pos] ?? {})) seen++
    pos++
  }
  if (skipLiterals) while (pos < text.length && 'literal' in (slots[pos] ?? {})) pos++
  return pos
}

/* -------------------------------------------------------------------------------------------------
 * Props
 * -----------------------------------------------------------------------------------------------*/

export interface MaskInputLabels {
  /** The validation message while the pattern is only partly filled. */
  incomplete: string
}

export const defaultMaskInputLabels: MaskInputLabels = {
  incomplete: 'Fill in the whole pattern.',
}

export interface MaskInputProps
  extends Omit<React.ComponentProps<'input'>, 'value' | 'defaultValue' | 'onChange' | 'type'> {
  /** The shape, like "(999) 999-9999". `9` takes a digit, `a` a letter, `*` either. */
  mask: string
  /** Pattern characters and what they accept, merged over the defaults: `{ h: /[0-9a-f]/i }`. */
  tokens?: Record<string, RegExp>
  /** The raw characters, without literals. Controlled. */
  value?: string
  /** The starting raw characters when uncontrolled. */
  defaultValue?: string
  /** Called on every edit with the raw characters, the text as shown, and whether it is full. */
  onValueChange?: (raw: string, formatted: string, complete: boolean) => void
  /** The hint shown for the unfilled part, one character per pattern character. Default: `_` for each token. */
  ghost?: string
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<MaskInputLabels>
  /** Classes for the input. `className` goes on the wrapper. */
  inputClassName?: string
}

/* -------------------------------------------------------------------------------------------------
 * MaskInput
 * -----------------------------------------------------------------------------------------------*/

/**
 * A text field that lays what you type into a pattern. Literals appear on their own, the caret
 * stays where it belongs when typing, deleting or pasting into the middle, and the rest of the
 * pattern waits as a faint ghost so you can see how much is left.
 */
function MaskInput({
  mask,
  tokens: tokensProp,
  value: valueProp,
  defaultValue = '',
  onValueChange,
  ghost: ghostProp,
  labels: labelsProp,
  className,
  inputClassName,
  placeholder,
  disabled,
  onFocus,
  onBlur,
  ...props
}: MaskInputProps) {
  const labels = useLabels('mask-input', defaultMaskInputLabels, labelsProp)
  const tokens = React.useMemo(() => ({ ...defaultMaskTokens, ...tokensProp }), [tokensProp])
  const slots = React.useMemo(() => toSlots(mask, tokens), [mask, tokens])
  const tokenCount = slots.filter((s) => 'token' in s).length

  const [rawState, setRawState] = React.useState(defaultValue)
  const raw = parse(valueProp ?? rawState, slots, false).raw
  const text = format(raw, slots)
  const complete = raw.length === tokenCount

  const ghost = ghostProp ?? slots.map((s) => ('literal' in s ? s.literal : '_')).join('')
  const [focused, setFocused] = React.useState(false)
  const showGhost = text !== '' || focused || !placeholder

  const ref = React.useRef<HTMLInputElement>(null)
  const caret = React.useRef<number | null>(null)

  React.useLayoutEffect(() => {
    const input = ref.current
    if (caret.current === null || !input || document.activeElement !== input) return
    input.setSelectionRange(caret.current, caret.current)
    caret.current = null
  })

  // A half filled pattern blocks the form, with the browser's own message bubble.
  React.useEffect(() => {
    ref.current?.setCustomValidity(text && !complete ? labels.incomplete : '')
  }, [text, complete, labels.incomplete])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target
    const inputType = (e.nativeEvent as InputEvent).inputType ?? ''
    const at = input.selectionStart ?? input.value.length
    let { raw: next, before } = parse(input.value, slots, true, at)
    // Deleting a literal changes nothing raw; take the character beside it instead.
    if (next === raw && input.value.length < text.length) {
      if (inputType === 'deleteContentForward')
        next = next.slice(0, before) + next.slice(before + 1)
      else if (before > 0) {
        next = next.slice(0, before - 1) + next.slice(before)
        before--
      }
    }
    const nextText = format(next, slots)
    caret.current = caretAt(before, slots, nextText, inputType.startsWith('insert') || before === 0)
    // The same raw value does not re-render, so put the caret back by hand.
    if (next === raw) {
      input.value = text
      input.setSelectionRange(caret.current, caret.current)
      caret.current = null
      return
    }
    if (valueProp === undefined) setRawState(next)
    onValueChange?.(next, nextText, next.length === tokenCount)
  }

  return (
    <div
      data-slot="mask-input"
      data-disabled={disabled ? '' : undefined}
      className={cn('relative w-full min-w-0', className)}
    >
      <input
        ref={ref}
        type="text"
        inputMode={
          slots.every((s) => 'literal' in s || s.token === defaultMaskTokens['9'])
            ? 'numeric'
            : 'text'
        }
        autoComplete="off"
        data-slot="mask-input-input"
        disabled={disabled}
        value={text}
        // The ghost stands in for the placeholder once it shows, so the two never overlap.
        placeholder={showGhost ? undefined : placeholder}
        onChange={handleChange}
        onFocus={(e) => {
          onFocus?.(e)
          setFocused(true)
        }}
        onBlur={(e) => {
          onBlur?.(e)
          setFocused(false)
        }}
        className={cn(
          'flex h-9 pointer-coarse:h-11 w-full min-w-0 rounded-lg border border-input bg-transparent px-3 py-1 text-base tabular-nums shadow-xs outline-none transition-[color,box-shadow] selection:bg-primary selection:text-primary-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm dark:bg-input/30',
          'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
          'aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40',
          inputClassName,
        )}
        {...props}
      />
      {showGhost && (
        // Same box and type as the input, so the hint lines up with the typed characters.
        <span
          aria-hidden
          data-slot="mask-input-ghost"
          className="pointer-events-none absolute inset-0 flex items-center overflow-hidden whitespace-pre border border-transparent px-3 py-1 text-base tabular-nums md:text-sm"
        >
          <span className="invisible">{text}</span>
          <span className="text-muted-foreground/60">{ghost.slice(text.length)}</span>
        </span>
      )}
    </div>
  )
}

export { MaskInput }
