'use client'

import * as React from 'react'
import { useReducedMotion } from '@/hooks/use-reduced-motion'

type Field = HTMLInputElement | HTMLTextAreaElement

/** Milliseconds each word takes to leave, and the longest the whole line takes to start. */
const WORD_MS = 550
const STAGGER_MS = 600

/**
 * Lets the text of a field leave word by word, each word fading, blurring and drifting up, while
 * the field itself is already empty. Call the function it returns with the field just before you
 * clear it, on send or on clear. It copies the text into a ghost laid over the field, so the field
 * stays usable at once and works the same controlled or not. With reduced motion the text fades.
 */
function useDissolve() {
  const reduced = useReducedMotion()
  const ghosts = React.useRef(new Set<HTMLElement>())
  React.useEffect(() => {
    const all = ghosts.current
    return () => {
      for (const ghost of all) ghost.remove()
    }
  }, [])

  return React.useCallback(
    (field: Field | null, text = field?.value ?? '') => {
      if (!field || !text.trim() || typeof field.animate !== 'function') return
      const box = field.getBoundingClientRect()
      const css = getComputedStyle(field)
      const multiline = field instanceof HTMLTextAreaElement
      const ghost = document.createElement('div')
      ghost.setAttribute('aria-hidden', 'true')
      Object.assign(ghost.style, {
        position: 'fixed',
        left: `${box.left}px`,
        top: `${box.top}px`,
        width: `${box.width}px`,
        height: `${box.height}px`,
        boxSizing: 'border-box',
        overflow: 'hidden',
        pointerEvents: 'none',
        zIndex: '100',
        // The same box and type as the field, so each word starts exactly over where it was.
        borderStyle: 'solid',
        borderColor: 'transparent',
        borderWidth: css.borderWidth,
        padding: css.padding,
        fontFamily: css.fontFamily,
        fontSize: css.fontSize,
        fontWeight: css.fontWeight,
        lineHeight: css.lineHeight,
        letterSpacing: css.letterSpacing,
        textAlign: css.textAlign,
        color: css.color,
        // An input centres its single line; a textarea wraps from the top.
        display: multiline ? 'block' : 'flex',
        alignItems: 'center',
        whiteSpace: multiline ? 'pre-wrap' : 'pre',
        overflowWrap: 'break-word',
      })
      const line = document.createElement('div')
      line.style.translate = `${-field.scrollLeft}px ${-field.scrollTop}px`
      ghost.appendChild(line)
      const words: HTMLElement[] = []
      // Split on whitespace but keep it, so the words keep their places.
      for (const part of text.split(/(\s+)/)) {
        if (!part) continue
        if (/^\s+$/.test(part)) {
          line.append(part)
          continue
        }
        const word = document.createElement('span')
        word.textContent = part
        word.style.display = 'inline-block'
        line.appendChild(word)
        words.push(word)
      }
      document.body.appendChild(ghost)
      ghosts.current.add(ghost)
      // The placeholder waits for the words to go, rather than showing through them.
      const placeholder = field.placeholder
      field.placeholder = ''
      const done = () => {
        ghost.remove()
        ghosts.current.delete(ghost)
        if (!field.placeholder) field.placeholder = placeholder
      }
      if (reduced) {
        ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200 }).finished.then(done, done)
        return
      }
      const step = Math.min(40, STAGGER_MS / words.length)
      const runs = words.map((word, i) =>
        word.animate(
          [
            { opacity: 1, filter: 'blur(0)', transform: 'translateY(0)' },
            { opacity: 0, filter: 'blur(6px)', transform: 'translateY(-0.6em)' },
          ],
          {
            duration: WORD_MS,
            delay: i * step,
            easing: 'cubic-bezier(0.33, 1, 0.68, 1)',
            fill: 'both',
          },
        ),
      )
      Promise.all(runs.map((run) => run.finished)).then(done, done)
    },
    [reduced],
  )
}

/** The first painted background in the element or the first of its descendants, for the dust. */
function surfaceColor(root: HTMLElement) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT)
  for (let el: Node | null = root, seen = 0; el && seen < 40; el = walker.nextNode(), seen++) {
    const color = getComputedStyle(el as Element).backgroundColor
    if (color && color !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(color)) return color
  }
  return getComputedStyle(root).color || '#888'
}

interface Grain {
  x: number
  y: number
  color: string
  delay: number
  life: number
  vx: number
  vy: number
  wobble: number
}

/** Milliseconds for the sweep that turns the element into dust, left to right. */
const SWEEP_MS = 700
/** Room around the element for the dust to drift into, in CSS pixels. */
const ROOM = 80

/**
 * Turns the element into dust: grains of its colors sweep away to the right and up and fade.
 *
 * shortcut: the grains take the element's background color, and an image's own pixels inside it,
 * rather than a true picture of the element; text and borders turn into dust of the surface color.
 * Upgrade to a DOM rasterizer if the dust must match every detail.
 */
function shatter(el: HTMLElement, onDone: () => void) {
  const box = el.getBoundingClientRect()
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx || !box.width || !box.height || typeof el.animate !== 'function') return null
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const width = box.width + ROOM * 2
  const height = box.height + ROOM * 2
  canvas.width = Math.round(width * dpr)
  canvas.height = Math.round(height * dpr)
  canvas.setAttribute('aria-hidden', 'true')
  Object.assign(canvas.style, {
    position: 'fixed',
    left: `${box.left - ROOM}px`,
    top: `${box.top - ROOM}px`,
    width: `${width}px`,
    height: `${height}px`,
    pointerEvents: 'none',
    zIndex: '100',
  })
  ctx.scale(dpr, dpr)

  // An image inside gives its own pixels where it sits. Cross origin images without CORS cannot
  // be read, and their area takes the surface color.
  const surface = surfaceColor(el)
  let pixels: { data: Uint8ClampedArray; left: number; top: number; w: number; h: number } | null =
    null
  const img = el.querySelector('img')
  if (img?.complete && img.naturalWidth) {
    const r = img.getBoundingClientRect()
    const w = Math.max(1, Math.round(r.width))
    const h = Math.max(1, Math.round(r.height))
    const scratch = document.createElement('canvas').getContext('2d')
    if (scratch) {
      scratch.canvas.width = w
      scratch.canvas.height = h
      try {
        scratch.drawImage(img, 0, 0, w, h)
        pixels = {
          data: scratch.getImageData(0, 0, w, h).data,
          left: r.left - box.left,
          top: r.top - box.top,
          w,
          h,
        }
      } catch {}
    }
  }
  const colorAt = (x: number, y: number) => {
    if (!pixels) return surface
    const px = Math.floor(x - pixels.left)
    const py = Math.floor(y - pixels.top)
    if (px < 0 || py < 0 || px >= pixels.w || py >= pixels.h) return surface
    const i = (py * pixels.w + px) * 4
    return `rgb(${pixels.data[i]} ${pixels.data[i + 1]} ${pixels.data[i + 2]})`
  }

  // About 4000 grains whatever the size, so a big card costs what a small one does.
  const cell = Math.max(3, Math.sqrt((box.width * box.height) / 4000))
  const grains: Grain[] = []
  for (let y = 0; y < box.height; y += cell)
    for (let x = 0; x < box.width; x += cell)
      grains.push({
        x,
        y,
        color: colorAt(x + cell / 2, y + cell / 2),
        // A grain leaves as the sweep's soft edge passes it (see the mask below).
        delay: (SWEEP_MS * (x / box.width + 0.25)) / 1.5 + Math.random() * 80,
        life: 600 + Math.random() * 500,
        vx: 20 + Math.random() * 70,
        vy: -(20 + Math.random() * 60),
        wobble: Math.random() * Math.PI * 2,
      })

  // The element is wiped away left to right behind a soft edge, while the grains take its place.
  const wipe = el.animate(
    [
      {
        maskImage: 'linear-gradient(90deg, transparent 40%, #000 60%)',
        maskSize: '250% 100%',
        maskPosition: '100% 0',
      },
      {
        maskImage: 'linear-gradient(90deg, transparent 40%, #000 60%)',
        maskSize: '250% 100%',
        maskPosition: '0% 0',
      },
    ],
    { duration: SWEEP_MS, fill: 'forwards' },
  )
  document.body.appendChild(canvas)
  const start = performance.now()
  const end = Math.max(...grains.map((g) => g.delay + g.life))
  let frame = 0
  const draw = (now: number) => {
    const time = now - start
    ctx.clearRect(0, 0, width, height)
    for (const g of grains) {
      const t = (time - g.delay) / g.life
      if (t < 0 || t > 1) continue
      const s = (t * g.life) / 1000
      ctx.globalAlpha = (1 - t) ** 1.5
      ctx.fillStyle = g.color
      const size = cell * (1 - t * 0.6)
      ctx.fillRect(
        ROOM + g.x + g.vx * s + Math.sin(g.wobble + t * 6) * 4 * t,
        ROOM + g.y + g.vy * s,
        size,
        size,
      )
    }
    if (time < end) frame = requestAnimationFrame(draw)
    else finish()
  }
  const finish = () => {
    canvas.remove()
    onDone()
  }
  frame = requestAnimationFrame(draw)
  return () => {
    cancelAnimationFrame(frame)
    wipe.cancel()
    canvas.remove()
  }
}

export interface DissolveProps extends React.ComponentProps<'div'> {
  /** Set it to turn the content into dust. It stays hidden afterwards until you unmount it. */
  dissolving?: boolean
  /** Called once the dust has settled: unmount it here. */
  onDone?: () => void
}

/**
 * Removes something with character: when `dissolving` turns on, the content turns into dust that
 * drifts away and fades, then `onDone` lets you unmount it. Wrap a card, a list row or an image.
 * With reduced motion it fades. While it goes it cannot be clicked or focused.
 */
function Dissolve({ dissolving = false, onDone, className, children, ...props }: DissolveProps) {
  const reduced = useReducedMotion()
  const self = React.useRef<HTMLDivElement>(null)
  const done = React.useRef(onDone)
  React.useEffect(() => {
    done.current = onDone
  })

  React.useEffect(() => {
    const el = self.current
    if (!dissolving || !el) return
    const finish = () => {
      el.style.opacity = '0'
      done.current?.()
    }
    let stop = reduced ? null : shatter(el, finish)
    if (!stop) {
      if (typeof el.animate === 'function') {
        const fade = el.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 250,
          fill: 'forwards',
        })
        fade.finished.then(finish, () => {})
        stop = () => fade.cancel()
      } else finish()
    }
    // Turned off before unmounting: the content comes back.
    return () => {
      stop?.()
      el.style.opacity = ''
    }
  }, [dissolving, reduced])

  return (
    <div
      ref={self}
      data-slot="dissolve"
      data-dissolving={dissolving || undefined}
      inert={dissolving || undefined}
      className={className}
      {...props}
    >
      {children}
    </div>
  )
}

export { Dissolve, useDissolve }
