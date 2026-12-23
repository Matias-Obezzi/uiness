'use client'

import { MonitorIcon, RotateCcwIcon, SmartphoneIcon, TabletIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { CodeBlock } from '@/components/ui/code-block'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { SegmentedControl, SegmentedControlItem } from '@/components/ui/segmented-control'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'

export type PlaygroundControl =
  | { name: string; type: 'boolean'; default?: boolean }
  | { name: string; type: 'select'; options: string[]; default?: string }
  | { name: string; type: 'text'; default?: string }

export type PlaygroundValues = Record<string, string | boolean>

export interface Docs05Labels {
  preview: string
  props: string
  code: string
  viewport: string
  desktop: string
  tablet: string
  mobile: string
  reset: string
}

export interface Docs05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  eyebrow?: React.ReactNode | null
  title?: React.ReactNode
  description?: React.ReactNode | null
  /** The component's name in the generated code, like `Button`. */
  component?: string
  /** Where the generated import comes from. `null` leaves the import out. */
  importPath?: string | null
  /** One control per prop. A prop named `children` is written as the element's text. */
  controls?: PlaygroundControl[]
  /** Draws the component with the current values. */
  render?: (values: PlaygroundValues) => React.ReactNode
  labels?: Partial<Docs05Labels>
}

const defaultLabels: Docs05Labels = {
  preview: 'Preview',
  props: 'Props',
  code: 'Code',
  viewport: 'Viewport',
  desktop: 'Desktop',
  tablet: 'Tablet',
  mobile: 'Mobile',
  reset: 'Reset',
}

const defaultControls: PlaygroundControl[] = [
  {
    name: 'variant',
    type: 'select',
    options: ['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'],
    default: 'default',
  },
  { name: 'size', type: 'select', options: ['sm', 'default', 'lg'], default: 'default' },
  { name: 'disabled', type: 'boolean', default: false },
  { name: 'loading', type: 'boolean', default: false },
  { name: 'children', type: 'text', default: 'Save changes' },
]

type ButtonVariant = React.ComponentProps<typeof Button>['variant']
type ButtonSize = React.ComponentProps<typeof Button>['size']

const defaultRender = (v: PlaygroundValues) => (
  <Button
    variant={v.variant as ButtonVariant}
    size={v.size as ButtonSize}
    disabled={v.disabled === true}
    loading={v.loading === true}
  >
    {String(v.children ?? '')}
  </Button>
)

const viewports = [
  { id: 'desktop', width: '100%', icon: MonitorIcon },
  { id: 'tablet', width: '768px', icon: TabletIcon },
  { id: 'mobile', width: '375px', icon: SmartphoneIcon },
] as const

type Viewport = (typeof viewports)[number]['id']

const fallback = (control: PlaygroundControl): string | boolean =>
  control.default ??
  (control.type === 'boolean' ? false : control.type === 'select' ? (control.options[0] ?? '') : '')

const defaultsOf = (controls: PlaygroundControl[]): PlaygroundValues =>
  Object.fromEntries(controls.map((c) => [c.name, fallback(c)]))

/**
 * The JSX for the current values. Props left at their default are left out, `true` booleans are
 * written bare, and long tags break one prop per line, the way people write them by hand.
 */
export function toJsx(component: string, values: PlaygroundValues, controls: PlaygroundControl[]) {
  const attrs: string[] = []
  let children = ''
  for (const c of controls) {
    const value = values[c.name] ?? fallback(c)
    if (c.name === 'children') {
      children = String(value)
      continue
    }
    if (value === fallback(c) || value === '' || value === false) continue
    attrs.push(value === true ? c.name : `${c.name}=${JSON.stringify(value)}`)
  }
  const inline = attrs.map((a) => ` ${a}`).join('')
  const open =
    inline.length + component.length > 60
      ? `<${component}\n${attrs.map((a) => `  ${a}`).join('\n')}\n`
      : `<${component}${inline}`
  return children
    ? `${open}>${children}</${component}>`
    : `${open}${open.endsWith('\n') ? '' : ' '}/>`
}

/**
 * A component playground for docs: a live preview in a frame you size to desktop, tablet or
 * phone, a panel of controls for each prop (switches, selects and text), and the JSX for the
 * current values, ready to copy. The panel sits beside the preview when there is room.
 */
function Docs05({
  eyebrow = 'Components',
  title = 'Button',
  description = 'Triggers an action. Change the props and copy the code.',
  component = 'Button',
  importPath = '@/components/ui/button',
  controls = defaultControls,
  render = defaultRender,
  labels: labelsProp,
  className,
  ...props
}: Docs05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const id = React.useId()
  const [values, setValues] = React.useState<PlaygroundValues>(() => defaultsOf(controls))
  const [viewport, setViewport] = React.useState<Viewport>('desktop')
  const width = viewports.find((v) => v.id === viewport)?.width
  const set = (name: string, value: string | boolean) =>
    setValues((prev) => ({ ...prev, [name]: value }))

  const jsx = toJsx(component, values, controls)
  const code = importPath ? `import { ${component} } from '${importPath}'\n\n${jsx}` : jsx

  return (
    <section
      data-slot="block-docs-05"
      aria-labelledby={`${id}-title`}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-6xl px-6 py-12">
        {eyebrow != null && <p className="mb-2 font-medium text-primary text-sm">{eyebrow}</p>}
        <h2 id={`${id}-title`} className="text-balance text-title">
          {title}
        </h2>
        {description != null && (
          <p className="mt-3 max-w-2xl text-pretty text-lead text-muted-foreground">
            {description}
          </p>
        )}

        <div className="mt-8 overflow-hidden rounded-2xl border">
          <div className="grid @3xl:grid-cols-[minmax(0,1fr)_17rem]">
            <div className="flex min-w-0 flex-col border-b @3xl:border-r @3xl:border-b-0">
              <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
                <span id={`${id}-preview`} className="font-medium text-sm">
                  {labels.preview}
                </span>
                <SegmentedControl
                  aria-label={labels.viewport}
                  size="sm"
                  value={viewport}
                  onValueChange={(v) => setViewport(v as Viewport)}
                >
                  {viewports.map((v) => (
                    <SegmentedControlItem
                      key={v.id}
                      value={v.id}
                      aria-label={labels[v.id]}
                      title={labels[v.id]}
                    >
                      <v.icon aria-hidden />
                    </SegmentedControlItem>
                  ))}
                </SegmentedControl>
              </div>
              <div className="flex flex-1 justify-center bg-muted/30 bg-[radial-gradient(var(--border)_1px,transparent_1px)] bg-size-[16px_16px] p-4">
                <section
                  aria-labelledby={`${id}-preview`}
                  data-viewport={viewport}
                  className="@container flex min-h-64 max-w-full items-center justify-center rounded-xl border bg-background p-6 shadow-sm transition-[width] duration-(--duration-slow,300ms) ease-(--easing-emphasized,cubic-bezier(0.16,1,0.3,1)) motion-reduce:transition-none"
                  style={{ width }}
                >
                  {render(values)}
                </section>
              </div>
            </div>

            <form
              aria-labelledby={`${id}-props`}
              onSubmit={(event) => event.preventDefault()}
              className="flex flex-col gap-4 p-4"
            >
              <div className="flex items-center justify-between">
                <h3 id={`${id}-props`} className="font-medium text-sm">
                  {labels.props}
                </h3>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setValues(defaultsOf(controls))}
                >
                  <RotateCcwIcon aria-hidden />
                  {labels.reset}
                </Button>
              </div>
              {controls.map((c) => {
                const fieldId = `${id}-${c.name}`
                const value = values[c.name] ?? fallback(c)
                if (c.type === 'boolean')
                  return (
                    <div key={c.name} className="flex items-center justify-between gap-3">
                      <label htmlFor={fieldId} className="font-mono text-sm">
                        {c.name}
                      </label>
                      <Switch
                        id={fieldId}
                        checked={value === true}
                        onCheckedChange={(on) => set(c.name, on)}
                      />
                    </div>
                  )
                return (
                  <div key={c.name} className="flex flex-col gap-1.5">
                    <label htmlFor={fieldId} className="font-mono text-sm">
                      {c.name}
                    </label>
                    {c.type === 'select' ? (
                      <NativeSelect
                        id={fieldId}
                        value={String(value)}
                        onChange={(event) => set(c.name, event.target.value)}
                        className="w-full"
                      >
                        {c.options.map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </NativeSelect>
                    ) : (
                      <Input
                        id={fieldId}
                        value={String(value)}
                        onChange={(event) => set(c.name, event.target.value)}
                      />
                    )}
                  </div>
                )
              })}
            </form>
          </div>
          <CodeBlock
            code={code}
            filename={labels.code}
            language="tsx"
            lineNumbers={false}
            className="rounded-none border-0 border-t"
          />
        </div>
      </div>
    </section>
  )
}

export { Docs05 }
