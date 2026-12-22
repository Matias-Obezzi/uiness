'use client'

import * as React from 'react'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'

export type JellyButtonProps = React.ComponentProps<'button'>

const SQUASH = '1.1 0.86'
/** Overshoots the other way, less each time, then rests: the wobble of a jelly settling. */
const WOBBLE: Keyframe[] = [
  { scale: '0.94 1.07', offset: 0.3 },
  { scale: '1.03 0.97', offset: 0.55 },
  { scale: '0.99 1.01', offset: 0.78 },
  { scale: '1 1' },
].map((frame) => ({ ...frame, easing: 'ease-in-out' }))

/**
 * A button that squishes when pressed and wobbles back like jelly when let go. Only the surface
 * behind the label stretches, so the words never blur or bend. Color it with `--jelly`, for
 * example `className="[--jelly:var(--color-rose-500)]"`.
 */
function JellyButton({
  className,
  children,
  onPointerDown,
  onClick,
  type = 'button',
  ...props
}: JellyButtonProps) {
  const reduced = useReducedMotion()
  const surface = React.useRef<HTMLSpanElement>(null)

  const play = (keyframes: Keyframe[], options: KeyframeAnimationOptions) => {
    const el = surface.current
    if (reduced || typeof el?.animate !== 'function') return
    // Start from wherever it is now, so a quick tap mid-squash does not jump.
    const from = getComputedStyle(el).scale
    for (const a of el.getAnimations()) a.cancel()
    el.animate([{ scale: from === 'none' || !from ? '1 1' : from }, ...keyframes], options)
  }

  return (
    <button
      type={type}
      data-slot="jelly-button"
      onPointerDown={(event) => {
        onPointerDown?.(event)
        if (event.pointerType === 'mouse' && event.button !== 0) return
        play([{ scale: SQUASH }], { duration: 120, easing: 'ease-out', fill: 'forwards' })
        // Let go anywhere, even off the button, and it wobbles back.
        const release = () => {
          window.removeEventListener('pointerup', release)
          window.removeEventListener('pointercancel', release)
          play(WOBBLE, { duration: 650 })
        }
        window.addEventListener('pointerup', release)
        window.addEventListener('pointercancel', release)
      }}
      onClick={(event) => {
        onClick?.(event)
        // Enter and Space click with no pointer: squish and wobble in one go.
        if (event.detail === 0)
          play([{ scale: SQUASH, offset: 0.15 }, ...WOBBLE], { duration: 750 })
      }}
      className={cn(
        'relative isolate inline-flex h-10 select-none items-center justify-center gap-2 rounded-full px-6 font-medium text-primary-foreground text-sm outline-none [--jelly:var(--primary)] focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 pointer-coarse:h-11 pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))] [&_svg]:size-4 [&_svg]:shrink-0',
        className,
      )}
      {...props}
    >
      <span
        ref={surface}
        aria-hidden="true"
        data-slot="jelly-button-surface"
        className="absolute inset-0 -z-10 rounded-[inherit] bg-(--jelly) shadow-sm"
      />
      {children}
    </button>
  )
}

export { JellyButton }
