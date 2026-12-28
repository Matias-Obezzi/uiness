import { DownloadIcon, ShuffleIcon } from 'lucide-react'
import { type ReactNode, useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { CopyButton } from '@/components/ui/copy-button'
import {
  GradientSurface,
  type GradientSurfaceHandle,
  gradientShapes,
  gradientSurfaces,
} from '@/components/ui/gradient-surface'
import { RadioCards, RadioCardsItem, RadioCardsTitle } from '@/components/ui/radio-cards'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { cn } from '@/lib/utils'
import { formatOklch, hexToOklch, oklchToHex } from '~/lib/color'
import { type Direction, directions } from '~/lib/directions'
import {
  type GradientSettings,
  gradientCode,
  gradientPrompt,
  type Harmony,
  harmonies,
  harmonyColors,
  themeColors,
} from '~/lib/gradient-colors'
import { useTheme } from '~/lib/theme'
import { useThemeChoice } from '~/lib/theme-choice'
import { themeScope, themeVars } from '~/lib/themes'

type Settings = GradientSettings & { colors: string[] }

const start: Settings = {
  colors: themeColors,
  shape: 'mesh',
  surface: 'grain',
  texture: 0.5,
  scale: 1,
  speed: 1,
  seed: 0,
}

const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)] as T

/** A 44px hit area on touch screens with no change in looks, as in button.tsx. */
const touch =
  'relative pointer-coarse:after:absolute pointer-coarse:after:inset-x-[min(0px,calc((100%_-_44px)/2))] pointer-coarse:after:inset-y-[min(0px,calc((100%_-_44px)/2))]'

/** A color input dressed as a swatch. The input is invisible, so the swatch shows its focus. */
function Swatch({
  label,
  color,
  hex,
  onChange,
  className,
}: {
  label: string
  color: string
  hex: string
  onChange: (hex: string) => void
  className?: string
}) {
  return (
    <label
      className={cn(
        touch,
        'block size-9 shrink-0 cursor-pointer rounded-md border shadow-xs has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50',
        className,
      )}
      style={{ background: color }}
    >
      <span className="sr-only">{label}</span>
      <input
        type="color"
        className="absolute inset-0 size-full cursor-pointer opacity-0"
        value={hex}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0 space-y-3">
      <legend className="mb-3 font-medium text-sm">{title}</legend>
      {children}
    </fieldset>
  )
}

function Range({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  onChange: (value: number) => void
}) {
  const id = useId()
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-sm">
        <span id={id}>{label}</span>
        <span className="font-mono text-muted-foreground tabular-nums">
          {value.toFixed(step < 0.1 ? 2 : 1)}
        </span>
      </div>
      <Slider
        aria-labelledby={id}
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={([v]) => onChange(v ?? value)}
      />
    </div>
  )
}

/**
 * Pick colors, a shape and a surface for a gradient surface, then take it away as code, a PNG
 * or a prompt. It wears the reader's theme, so "from the theme" shows their chart colors.
 */
export function GradientStudio() {
  const [s, setS] = useState(start)
  const [harmony, setHarmony] = useState<Harmony | ''>('theme')
  const [base, setBase] = useState('#6d5dfc')
  const surfaceRef = useRef<GradientSurfaceHandle>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const { theme } = useTheme()
  const chosen = themeVars(useThemeChoice())[theme]
  const set = (patch: Partial<Settings>) => setS((prev) => ({ ...prev, ...patch }))

  // A color input speaks hex only; a theme variable shows the reader's own value.
  const hexOf = (color: string) =>
    oklchToHex(color.replace(/var\(--(chart-\d)\)/, (_, name) => chosen[name] ?? '')) ?? '#000000'

  const derive = (next: Harmony, from: string) => {
    setHarmony(next)
    set({ colors: harmonyColors(next, from) })
  }

  const preset = (d: Direction) => {
    const vars = themeVars(d.theme)[theme]
    setHarmony('')
    set({
      ...d.gradient,
      colors: [1, 2, 3, 4, 5].map((i) => vars[`chart-${i}`] ?? ''),
      scale: 1,
      speed: d.theme.motion === 'none' ? 0 : 1,
      seed: 0,
    })
  }

  const shuffle = () => {
    const nextBase = oklchToHex(formatOklch({ l: 0.62, c: 0.15, h: Math.random() * 360 }))
    if (nextBase) setBase(nextBase)
    const next = pick(Object.keys(harmonies).filter((h) => h !== 'theme') as Harmony[])
    setHarmony(next)
    set({
      colors: harmonyColors(next, nextBase ?? base),
      shape: pick(gradientShapes),
      surface: pick(gradientSurfaces),
      texture: Math.round(4 + Math.random() * 14) / 20,
      seed: Math.floor(Math.random() * 100),
    })
  }

  const download = async () => {
    const frame = frameRef.current
    const blob = await surfaceRef.current?.toBlob()
    if (!frame || !blob) return
    // The canvas draws at most 1.5 pixels per CSS pixel; the file matches the screen's density.
    const ratio = window.devicePixelRatio || 1
    const w = Math.round(frame.clientWidth * ratio)
    const h = Math.round(frame.clientHeight * ratio)
    const bitmap = await createImageBitmap(blob)
    let file: Blob = blob
    if (bitmap.width !== w || bitmap.height !== h) {
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      canvas.getContext('2d')?.drawImage(bitmap, 0, 0, w, h)
      file = (await new Promise<Blob | null>((done) => canvas.toBlob(done))) ?? blob
    }
    bitmap.close()
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = `gradient-${s.shape}-${s.surface}.png`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <div
      {...themeScope}
      className="@container not-prose my-6 overflow-hidden rounded-xl border bg-background"
    >
      <div ref={frameRef}>
        <GradientSurface ref={surfaceRef} {...s} className="aspect-video w-full" />
      </div>
      <div className="flex flex-wrap gap-2 border-t p-3">
        <CopyButton value={() => gradientCode(s)} variant="default" label="Copy code">
          Copy code
        </CopyButton>
        <Button variant="outline" onClick={download}>
          <DownloadIcon /> Download PNG
        </Button>
        <CopyButton value={() => gradientPrompt(s)} variant="outline" label="Copy prompt">
          Copy prompt
        </CopyButton>
        <Button variant="ghost" className="@md:ml-auto" onClick={shuffle}>
          <ShuffleIcon /> Shuffle
        </Button>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 border-t p-4 @2xl:p-6">
        <Group title="Colors">
          <div className="flex items-center gap-2">
            <Swatch
              label="Base color"
              color={base}
              hex={base}
              onChange={(hex) => {
                setBase(hex)
                derive(harmony && harmony !== 'theme' ? harmony : 'analogous', hex)
              }}
            />
            <Select value={harmony} onValueChange={(v) => derive(v as Harmony, base)}>
              <SelectTrigger
                aria-label="Harmony"
                className="w-0 min-w-0 flex-1 @md:w-56 @md:flex-none"
              >
                <SelectValue placeholder="Custom" />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(harmonies) as Harmony[]).map((h) => (
                  <SelectItem key={h} value={h}>
                    {harmonies[h]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-wrap gap-2">
            {s.colors.map((color, i) => (
              <Swatch
                // biome-ignore lint/suspicious/noArrayIndexKey: swatches are positional
                key={i}
                label={`Color ${i + 1} of ${s.colors.length}`}
                color={color}
                hex={hexOf(color)}
                className="size-11 rounded-lg"
                onChange={(hex) => {
                  setHarmony('')
                  set({ colors: s.colors.map((c, j) => (j === i ? hexToOklch(hex) : c)) })
                }}
              />
            ))}
          </div>
        </Group>

        <Group title="Shape">
          <RadioCards
            aria-label="Shape"
            value={s.shape}
            onValueChange={(v) => set({ shape: v as Settings['shape'] })}
            className="grid-cols-2 gap-2 @md:grid-cols-4"
          >
            {gradientShapes.map((shape) => (
              <RadioCardsItem key={shape} value={shape} indicator={false} className="p-1.5">
                <GradientSurface
                  {...s}
                  shape={shape}
                  speed={0}
                  className="aspect-[4/3] w-full rounded-lg"
                />
                <RadioCardsTitle className="px-1 pb-0.5 font-normal text-xs">
                  {shape}
                </RadioCardsTitle>
              </RadioCardsItem>
            ))}
          </RadioCards>
          <div className="grid gap-4 @md:grid-cols-2">
            <Range
              label="Size"
              value={s.scale}
              min={0.25}
              max={3}
              step={0.05}
              onChange={(scale) => set({ scale })}
            />
            <Range
              label="Speed"
              value={s.speed}
              min={0}
              max={3}
              step={0.1}
              onChange={(speed) => set({ speed })}
            />
          </div>
        </Group>

        <Group title="Surface">
          <RadioCards
            aria-label="Surface"
            value={s.surface}
            onValueChange={(v) => set({ surface: v as Settings['surface'] })}
            className="grid-cols-3 gap-2 @md:grid-cols-5"
          >
            {gradientSurfaces.map((surface) => (
              <RadioCardsItem key={surface} value={surface} indicator={false} className="p-1.5">
                <GradientSurface
                  {...s}
                  surface={surface}
                  speed={0}
                  className="aspect-[4/3] w-full rounded-lg"
                />
                <RadioCardsTitle className="px-1 pb-0.5 font-normal text-xs">
                  {surface}
                </RadioCardsTitle>
              </RadioCardsItem>
            ))}
          </RadioCards>
          <Range
            label="Texture"
            value={s.texture}
            min={0}
            max={1}
            step={0.05}
            onChange={(texture) => set({ texture })}
          />
        </Group>

        <Group title="Presets">
          <p className="text-muted-foreground text-sm">
            The surface that fits each direction, in its chart colors.
          </p>
          <div className="flex flex-wrap gap-2">
            {directions.map((d) => (
              <Button key={d.name} variant="outline" size="sm" onClick={() => preset(d)}>
                <span
                  aria-hidden
                  className="size-3 rounded-full border"
                  style={{
                    background: `linear-gradient(135deg, ${[1, 3, 5].map((i) => themeVars(d.theme)[theme][`chart-${i}`]).join(', ')})`,
                  }}
                />
                {d.name}
              </Button>
            ))}
          </div>
        </Group>
      </div>
    </div>
  )
}
