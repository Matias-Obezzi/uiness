'use client'

import * as React from 'react'
import { NumberField, type NumberFieldProps } from '@/components/ui/number-field'
import { cn } from '@/lib/utils'

export interface ScrubInputProps extends NumberFieldProps {
  /** What you drag: a short label like "W", or an icon. It also names the field. */
  label: React.ReactNode
}

/** Shift takes ten times the step and Alt a tenth, while dragging and with the arrow keys. */
const factor = (e: { shiftKey: boolean; altKey: boolean }) => (e.shiftKey ? 10 : e.altKey ? 0.1 : 1)

function clamp(n: number, min?: number, max?: number) {
  if (min !== undefined && n < min) return min
  if (max !== undefined && n > max) return max
  return n
}

/** Rounds to the decimals of `step`, so 0.1 + 0.2 lands on 0.3. */
function snap(n: number, step: number) {
  const decimals = String(Number(step.toPrecision(12))).split('.')[1]?.length ?? 0
  return Number(n.toFixed(decimals))
}

/**
 * A number field with a label you drag sideways to change the value, one step per pixel, the
 * way design tools do it. With a mouse the pointer is locked, so a drag never runs out of
 * screen. A click on the label still just focuses the field, and typing and the arrow keys
 * work as in `NumberField`.
 */
function ScrubInput({
  label,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  min,
  max,
  step = 1,
  id,
  disabled,
  readOnly,
  className,
  inputClassName,
  onKeyDown,
  ...props
}: ScrubInputProps) {
  const [uncontrolled, setUncontrolled] = React.useState<number | null>(defaultValue)
  const controlled = valueProp !== undefined
  const value = controlled ? valueProp : uncontrolled
  const autoId = React.useId()
  const inputId = id ?? autoId
  const interactive = !disabled && !readOnly

  // Pointer moves come faster than renders, so each one builds on the last, not on the render.
  const latest = React.useRef(value)
  React.useLayoutEffect(() => {
    latest.current = value
  })
  const drag = React.useRef<{ x: number; travel: number } | null>(null)
  const scrubbed = React.useRef(false)

  const change = (next: number | null) => {
    const clamped = next === null ? null : clamp(next, min, max)
    if (clamped === latest.current) return
    latest.current = clamped
    if (!controlled) setUncontrolled(clamped)
    onValueChange?.(clamped)
  }

  const nudge = (delta: number, by: number) =>
    change(snap((latest.current ?? clamp(0, min, max)) + delta * by, by))

  const end = (e: React.PointerEvent<HTMLLabelElement>) => {
    drag.current = null
    if (document.pointerLockElement === e.currentTarget) document.exitPointerLock()
  }

  return (
    <div
      data-slot="scrub-input"
      data-disabled={disabled ? '' : undefined}
      className={cn(
        'flex h-9 pointer-coarse:h-11 w-28 min-w-0 items-stretch overflow-hidden rounded-lg border border-input bg-transparent shadow-xs transition-[color,box-shadow] dark:bg-input/30',
        'has-[input:focus-visible]:border-ring has-[input:focus-visible]:ring-[3px] has-[input:focus-visible]:ring-ring/50',
        'has-[input[aria-invalid=true]]:border-destructive has-[input[aria-invalid=true]]:ring-destructive/20 dark:has-[input[aria-invalid=true]]:ring-destructive/40',
        'data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50',
        className,
      )}
    >
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: the click only cancels focus after a drag; the keyboard has the input */}
      <label
        htmlFor={inputId}
        data-slot="scrub-input-handle"
        onPointerDown={(e) => {
          if (e.button !== 0 || !interactive) return
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { x: e.clientX, travel: 0 }
          scrubbed.current = false
        }}
        onPointerMove={(e) => {
          const d = drag.current
          if (!d) return
          // While locked the pointer stays put and only reports how far it moved.
          const locked = document.pointerLockElement === e.currentTarget
          const dx = locked ? e.movementX : e.clientX - d.x
          d.x = e.clientX
          d.travel += Math.abs(dx)
          // A few pixels of slack, so a click focuses the field instead of nudging it.
          if (d.travel < 3) return
          if (!scrubbed.current) {
            scrubbed.current = true
            if (e.pointerType === 'mouse') {
              // Not every browser has pointer lock, and it may refuse; the capture carries on.
              Promise.resolve(e.currentTarget.requestPointerLock?.()).catch(() => {})
            }
          }
          if (dx) nudge(dx, step * factor(e))
        }}
        onPointerUp={end}
        onPointerCancel={end}
        onClick={(e) => {
          // After a drag the click would focus the field; the value already changed.
          if (scrubbed.current) e.preventDefault()
        }}
        className={cn(
          'flex shrink-0 cursor-ew-resize touch-none select-none items-center justify-center ps-2.5 pe-1 pointer-coarse:min-w-11 text-muted-foreground text-xs transition-colors hover:text-foreground [&_svg]:size-3.5',
          !interactive && 'cursor-[inherit] hover:text-muted-foreground',
        )}
      >
        {label}
      </label>
      <NumberField
        id={inputId}
        value={value}
        onValueChange={change}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        readOnly={readOnly}
        onKeyDown={(e) => {
          onKeyDown?.(e)
          const direction = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0
          if (e.defaultPrevented || !interactive || !direction || factor(e) === 1) return
          // Handled here, so the field's own one step arrow keys stand aside.
          e.preventDefault()
          nudge(direction, step * factor(e))
        }}
        // The box and the focus ring are drawn above, and dragging replaces the buttons.
        className="h-auto pointer-coarse:h-auto w-auto flex-1 rounded-none border-0 bg-transparent shadow-none has-[input:focus-visible]:ring-0 data-[disabled]:opacity-100 dark:bg-transparent [&>button]:hidden"
        inputClassName={cn('px-1 text-start', inputClassName)}
        {...props}
      />
    </div>
  )
}

export { ScrubInput }
