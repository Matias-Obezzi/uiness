'use client'

import { FlipHorizontal2Icon, HistoryIcon, Redo2Icon, RotateCcwIcon, Undo2Icon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Compare } from '@/components/ui/compare'
import { type CropArea, ImageCropper } from '@/components/ui/image-cropper'
import { coverScale, PhotoStraighten } from '@/components/ui/photo-straighten'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { Slider } from '@/components/ui/slider'
import { cn } from '@/lib/utils'

export type ImageAdjustment = 'brightness' | 'contrast' | 'saturation' | 'warmth'

export interface ImageEdit {
  /** Each from -100 to 100, 0 leaving the photo as it is. */
  adjust: Record<ImageAdjustment, number>
  /** A key of `presets`, or `none`. */
  preset: string
  /** Degrees clockwise. */
  angle: number
  flip: boolean
  /** In pixels of the image, `null` for the whole of it. */
  crop: CropArea | null
}

export interface ImagePreset {
  name: string
  /** A CSS filter, applied under the adjustments. */
  filter: string
}

export interface Editor03Labels {
  title: string
  undo: string
  redo: string
  mode: string
  modes: { adjust: string; crop: string; straighten: string }
  canvas: string
  adjustments: string
  adjust: Record<ImageAdjustment, string>
  compare: string
  before: string
  after: string
  aspect: string
  free: string
  applyCrop: string
  resetCrop: string
  flip: string
  presets: string
  history: string
  /** History step names. */
  steps: {
    open: string
    adjust: (name: string, value: number) => string
    preset: (name: string) => string
    crop: string
    resetCrop: string
    straighten: (angle: number) => string
    flip: string
  }
}

export interface Editor03Props extends Omit<React.ComponentProps<'section'>, 'onChange'> {
  src?: string
  alt?: string
  /** The filter strip. `none` is added in front. */
  presets?: Record<string, ImagePreset>
  defaultEdit?: ImageEdit
  /** Every edit, undo and redo. */
  onChange?: (edit: ImageEdit) => void
  labels?: Partial<Editor03Labels>
}

const defaultLabels: Editor03Labels = {
  title: 'Photo',
  undo: 'Undo',
  redo: 'Redo',
  mode: 'Tool',
  modes: { adjust: 'Adjust', crop: 'Crop', straighten: 'Straighten' },
  canvas: 'Photo being edited',
  adjustments: 'Adjustments',
  adjust: {
    brightness: 'Brightness',
    contrast: 'Contrast',
    saturation: 'Saturation',
    warmth: 'Warmth',
  },
  compare: 'Compare with the original',
  before: 'Before',
  after: 'After',
  aspect: 'Aspect ratio',
  free: 'Free',
  applyCrop: 'Apply crop',
  resetCrop: 'Reset crop',
  flip: 'Flip horizontally',
  presets: 'Filters',
  history: 'History',
  steps: {
    open: 'Open',
    adjust: (name, value) => `${name} ${value > 0 ? '+' : ''}${value}`,
    preset: (name) => `Filter: ${name}`,
    crop: 'Crop',
    resetCrop: 'Reset crop',
    straighten: (angle) => `Straighten ${angle}°`,
    flip: 'Flip',
  },
}

const defaultPresets: Record<string, ImagePreset> = {
  vivid: { name: 'Vivid', filter: 'saturate(1.45) contrast(1.1)' },
  warm: { name: 'Warm', filter: 'sepia(0.35) saturate(1.25)' },
  fade: { name: 'Fade', filter: 'contrast(0.82) brightness(1.1) saturate(0.75)' },
  mono: { name: 'Mono', filter: 'grayscale(1)' },
  noir: { name: 'Noir', filter: 'grayscale(1) contrast(1.45) brightness(0.9)' },
}

const original: ImageEdit = {
  adjust: { brightness: 0, contrast: 0, saturation: 0, warmth: 0 },
  preset: 'none',
  angle: 0,
  flip: false,
  crop: null,
}

const ADJUSTMENTS: ImageAdjustment[] = ['brightness', 'contrast', 'saturation', 'warmth']
const ASPECTS: [string, number | undefined][] = [
  ['free', undefined],
  ['1:1', 1],
  ['4:3', 4 / 3],
  ['16:9', 16 / 9],
]

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

function filterOf(edit: ImageEdit, presets: Record<string, ImagePreset>) {
  const { brightness, contrast, saturation, warmth } = edit.adjust
  return [
    presets[edit.preset]?.filter,
    `brightness(${1 + brightness / 200})`,
    `contrast(${1 + contrast / 200})`,
    `saturate(${1 + saturation / 100})`,
    // Warm leans to sepia, cool turns the hue toward blue.
    warmth > 0 ? `sepia(${warmth / 200})` : `hue-rotate(${warmth * 0.3}deg)`,
  ]
    .filter(Boolean)
    .join(' ')
}

interface Step {
  label: string
  edit: ImageEdit
}

/**
 * Named undo history, like a photo editor's History panel: one gesture (a press or a key and what
 * follows, such as a slider drag) is one step, and any step can be jumped back to.
 */
function useHistory(initial: Step, onChange?: (edit: ImageEdit) => void) {
  const [history, setHistory] = React.useState({ steps: [initial], at: 0 })
  const fresh = React.useRef(true)
  const commit = (next: typeof history) => {
    setHistory(next)
    onChange?.((next.steps[next.at] as Step).edit)
  }
  const edit = (step: Step) => {
    const push = fresh.current
    fresh.current = false
    const { steps, at } = history
    commit(
      push
        ? { steps: [...steps.slice(0, at + 1), step], at: at + 1 }
        : { steps: steps.map((s, i) => (i === at ? step : s)), at },
    )
  }
  const go = (to: number) => {
    const at = clamp(to, 0, history.steps.length - 1)
    if (at !== history.at) commit({ ...history, at })
  }
  return {
    ...history,
    present: (history.steps[history.at] as Step).edit,
    edit,
    go,
    gesture: () => {
      fresh.current = true
    },
  }
}

const inField = (target: EventTarget) =>
  target instanceof Element && !!target.closest('input, textarea, select, [contenteditable="true"]')

/**
 * A photo editor. Adjust brightness, contrast, saturation and warmth with sliders and compare
 * against the original with a divider; crop to a free or fixed ratio; level the horizon on a
 * ruler; flip; and pick a filter from a strip of live thumbnails. Every change lands in a
 * History panel you can jump back through, and Ctrl or ⌘ Z undoes (Shift redoes).
 *
 * The edits are CSS filters and transforms over the original, so nothing is re-encoded and
 * `onChange` hands back a small object to save or to apply on a server.
 */
function Editor03({
  src = '/img/gallery-2.png',
  alt = 'Green hills over a lake',
  presets = defaultPresets,
  defaultEdit = original,
  onChange,
  labels: labelsProp,
  className,
  ...props
}: Editor03Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const history = useHistory({ label: labels.steps.open, edit: defaultEdit }, onChange)
  const edit = history.present
  const [mode, setMode] = React.useState<'adjust' | 'crop' | 'straighten'>('adjust')
  const [comparing, setComparing] = React.useState(false)
  const [aspect, setAspect] = React.useState('free')
  const [natural, setNatural] = React.useState<{ width: number; height: number } | null>(null)
  const [pendingCrop, setPendingCrop] = React.useState<CropArea | null>(null)
  const allPresets: Record<string, ImagePreset> = {
    none: { name: 'Original', filter: '' },
    ...presets,
  }
  const filter = filterOf(edit, allPresets)

  const change = (label: string, next: Partial<ImageEdit>) =>
    history.edit({ label, edit: { ...edit, ...next } })

  const onKeyDown = (e: React.KeyboardEvent) => {
    const letter = e.key.toLowerCase()
    if (e.defaultPrevented || !(e.ctrlKey || e.metaKey) || inField(e.target)) return
    if (letter === 'y' || (letter === 'z' && e.shiftKey)) history.go(history.at + 1)
    else if (letter === 'z') history.go(history.at - 1)
    else return
    e.preventDefault()
  }

  const crop = edit.crop
  const ratio = crop ? crop.width / crop.height : natural ? natural.width / natural.height : 3 / 2
  // The photo as edited: cropped by sizing it past its frame, then turned and filtered. The
  // original for the comparison keeps the crop and the turn, so the two line up.
  const photo = (filtered: boolean) => (
    <div className="relative w-full overflow-hidden" style={{ aspectRatio: ratio }}>
      <img
        src={src}
        alt={filtered ? alt : ''}
        draggable={false}
        onLoad={(e) =>
          setNatural({
            width: e.currentTarget.naturalWidth,
            height: e.currentTarget.naturalHeight,
          })
        }
        className="absolute max-w-none origin-center"
        style={{
          filter: filtered ? filter : undefined,
          ...(crop && natural
            ? {
                width: `${(natural.width / crop.width) * 100}%`,
                height: `${(natural.height / crop.height) * 100}%`,
                left: `${(-crop.x / crop.width) * 100}%`,
                top: `${(-crop.y / crop.height) * 100}%`,
              }
            : { inset: 0, width: '100%', height: '100%' }),
          transform: `rotate(${edit.angle}deg) scale(${coverScale(edit.angle, ratio, 1) * (edit.flip ? -1 : 1)}, ${coverScale(edit.angle, ratio, 1)})`,
        }}
      />
    </div>
  )

  return (
    <section
      data-slot="block-editor-03"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      onKeyDown={onKeyDown}
      onPointerDownCapture={history.gesture}
      onKeyDownCapture={history.gesture}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-4 py-10 @xl:px-6">
        <div className="overflow-clip rounded-2xl border bg-card shadow-sm">
          <header className="flex flex-wrap items-center gap-2 border-b px-3 py-2">
            <h2 id={`${id}-title`} className="me-auto text-subheading">
              {labels.title}
            </h2>
            <SegmentedControl
              aria-label={labels.mode}
              size="sm"
              value={mode}
              onValueChange={(v) => {
                setMode(v as typeof mode)
                setComparing(false)
              }}
            >
              {(['adjust', 'crop', 'straighten'] as const).map((m) => (
                <SegmentedControlItem key={m} value={m}>
                  {labels.modes[m]}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
            <div className="flex">
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                aria-label={labels.undo}
                aria-keyshortcuts="Control+Z Meta+Z"
                disabled={history.at === 0}
                onClick={() => history.go(history.at - 1)}
              >
                <Undo2Icon />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                aria-label={labels.redo}
                aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z"
                disabled={history.at === history.steps.length - 1}
                onClick={() => history.go(history.at + 1)}
              >
                <Redo2Icon />
              </Button>
            </div>
          </header>

          <div className="grid @3xl:grid-cols-[minmax(0,1fr)_16rem]">
            <div className="flex min-w-0 flex-col">
              <section
                aria-label={labels.canvas}
                className="flex min-h-72 items-center justify-center bg-muted/40 p-4 @xl:p-6"
              >
                <div
                  // The crop and straighten tools draw their own photo; the variable filters it too.
                  className="w-full [&_img]:[filter:var(--photo-filter)]"
                  style={
                    {
                      maxWidth: `min(100%, ${(26 * ratio).toFixed(2)}rem)`,
                      '--photo-filter': mode === 'adjust' ? undefined : filter,
                    } as React.CSSProperties
                  }
                >
                  {mode === 'crop' ? (
                    <ImageCropper
                      key={aspect}
                      src={src}
                      alt={alt}
                      aspect={ASPECTS.find(([k]) => k === aspect)?.[1]}
                      onCropComplete={setPendingCrop}
                    />
                  ) : mode === 'straighten' ? (
                    <PhotoStraighten
                      src={src}
                      alt={alt}
                      value={edit.angle}
                      onValueChange={(angle) => change(labels.steps.straighten(angle), { angle })}
                    />
                  ) : comparing ? (
                    <Compare
                      className="overflow-hidden rounded-md"
                      labels={[labels.before, labels.after]}
                      before={photo(false)}
                      after={photo(true)}
                      aria-label={labels.compare}
                    />
                  ) : (
                    <div className="overflow-hidden rounded-md shadow-sm">{photo(true)}</div>
                  )}
                </div>
              </section>

              <div className="border-t p-3">
                <h3 id={`${id}-presets`} className="mb-2 font-medium text-sm">
                  {labels.presets}
                </h3>
                <div
                  role="radiogroup"
                  aria-labelledby={`${id}-presets`}
                  className="flex gap-2 overflow-x-auto overscroll-x-contain pb-1"
                >
                  {Object.entries(allPresets).map(([key, preset]) => (
                    // biome-ignore lint/a11y/useSemanticElements: a thumbnail button reads better than a native radio
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      aria-checked={edit.preset === key}
                      onClick={() =>
                        edit.preset !== key &&
                        change(labels.steps.preset(preset.name), { preset: key })
                      }
                      className="group flex shrink-0 flex-col items-center gap-1 rounded-md p-1 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                    >
                      <img
                        src={src}
                        alt=""
                        className="size-16 rounded-md object-cover ring-offset-2 ring-offset-card group-aria-checked:ring-2 group-aria-checked:ring-primary"
                        style={{ filter: preset.filter || undefined }}
                      />
                      <span className="text-muted-foreground group-aria-checked:text-foreground">
                        {preset.name}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <aside className="flex flex-col gap-5 border-t p-4 @3xl:border-t-0 @3xl:border-s">
              {mode === 'adjust' && (
                <section aria-labelledby={`${id}-adjust`} className="flex flex-col gap-4">
                  <h3 id={`${id}-adjust`} className="font-medium text-sm">
                    {labels.adjustments}
                  </h3>
                  {ADJUSTMENTS.map((key) => (
                    <div key={key} className="flex flex-col gap-2">
                      <div className="flex justify-between text-sm">
                        <span id={`${id}-${key}`}>{labels.adjust[key]}</span>
                        <span className="text-muted-foreground tabular-nums">
                          {edit.adjust[key]}
                        </span>
                      </div>
                      <Slider
                        aria-labelledby={`${id}-${key}`}
                        min={-100}
                        max={100}
                        value={[edit.adjust[key]]}
                        onValueChange={([v = 0]) =>
                          change(labels.steps.adjust(labels.adjust[key], v), {
                            adjust: { ...edit.adjust, [key]: v },
                          })
                        }
                      />
                    </div>
                  ))}
                  <Button
                    variant="outline"
                    size="sm"
                    aria-pressed={comparing}
                    onClick={() => setComparing(!comparing)}
                    className="aria-pressed:border-primary aria-pressed:bg-primary/10"
                  >
                    {labels.compare}
                  </Button>
                </section>
              )}

              {mode === 'crop' && (
                <section aria-labelledby={`${id}-aspect`} className="flex flex-col gap-3">
                  <h3 id={`${id}-aspect`} className="font-medium text-sm">
                    {labels.aspect}
                  </h3>
                  <SegmentedControl
                    aria-labelledby={`${id}-aspect`}
                    size="sm"
                    value={aspect}
                    onValueChange={setAspect}
                  >
                    {ASPECTS.map(([key]) => (
                      <SegmentedControlItem key={key} value={key}>
                        {key === 'free' ? labels.free : key}
                      </SegmentedControlItem>
                    ))}
                  </SegmentedControl>
                  <Button
                    size="sm"
                    disabled={!pendingCrop}
                    onClick={() => {
                      if (!pendingCrop) return
                      change(labels.steps.crop, { crop: pendingCrop })
                      setMode('adjust')
                    }}
                  >
                    {labels.applyCrop}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={!edit.crop}
                    onClick={() => change(labels.steps.resetCrop, { crop: null })}
                  >
                    {labels.resetCrop}
                  </Button>
                </section>
              )}

              {mode === 'straighten' && (
                <Button
                  variant="outline"
                  size="sm"
                  aria-pressed={edit.flip}
                  onClick={() => change(labels.steps.flip, { flip: !edit.flip })}
                  className="aria-pressed:border-primary aria-pressed:bg-primary/10"
                >
                  <FlipHorizontal2Icon />
                  {labels.flip}
                </Button>
              )}

              <section aria-labelledby={`${id}-history`} className="flex flex-col gap-2">
                <h3 id={`${id}-history`} className="flex items-center gap-1.5 font-medium text-sm">
                  <HistoryIcon aria-hidden className="size-4 text-muted-foreground" />
                  {labels.history}
                </h3>
                <ol className="flex max-h-56 flex-col gap-0.5 overflow-y-auto">
                  {history.steps.map((step, i) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: steps are positional, labels repeat
                    <li key={i}>
                      <button
                        type="button"
                        aria-current={i === history.at ? 'step' : undefined}
                        onClick={() => history.go(i)}
                        className={cn(
                          'relative flex w-full items-center gap-2 rounded-md px-2 py-1 text-start text-sm outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring/60 aria-[current]:bg-accent pointer-coarse:py-2.5',
                          i > history.at &&
                            'text-muted-foreground line-through decoration-muted-foreground/40',
                        )}
                      >
                        {i === 0 && <RotateCcwIcon aria-hidden className="size-3.5" />}
                        <span className="truncate">{step.label}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              </section>
            </aside>
          </div>
        </div>
      </div>
    </section>
  )
}

export { Editor03 }
