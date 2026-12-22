'use client'

import { ArrowLeftIcon, CircleAlertIcon, CircleCheckIcon, FileSpreadsheetIcon } from 'lucide-react'
import * as React from 'react'
import { Button } from '@/components/ui/button'
import { Dropzone, type DropzoneRejection } from '@/components/ui/dropzone'
import { NativeSelect } from '@/components/ui/native-select'
import { Progress } from '@/components/ui/progress'
import { Stepper } from '@/components/ui/stepper'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'

/** A column your app takes in. */
export interface ImportField {
  key: string
  label: string
  required?: boolean
  /** Other header names that should map to this field on their own, like `e-mail`. */
  aliases?: string[]
  /** Returns what is wrong with a value, or nothing when it is fine. Empty values never get here. */
  validate?: (value: string) => string | undefined
}

/** One row ready to import, keyed by field. */
export type ImportRow = Record<string, string>

export interface ImportContext {
  /** Aborted when the block goes away. */
  signal: AbortSignal
  /** Report progress from 0 to 1. */
  onProgress: (progress: number) => void
}

export interface FileUpload05Labels {
  steps: [string, string, string, string]
  drop: string
  browse: string
  sample: string
  unreadable: string
  /** `{name}` is replaced with the file name and `{count}` with its rows. */
  fileInfo: string
  column: string
  skip: string
  example: string
  preview: string
  required: string
  /** `{fields}` is replaced. */
  missing: string
  back: string
  next: string
  ready: (count: number) => string
  problems: (count: number) => string
  onlyProblems: string
  row: string
  empty: string
  import: (count: number) => string
  importing: string
  imported: (count: number) => string
  skipped: (count: number) => string
  again: string
  failed: string
}

export interface FileUpload05Props extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode
  description?: React.ReactNode | null
  /** The columns to fill. Default: name, email, company and plan. */
  fields?: ImportField[]
  /** What "Try the sample file" loads. `null` hides the button. */
  sample?: string | null
  /** Largest file in bytes. Default 5 MB. */
  maxSize?: number
  /** Imports the valid rows. Without it the import is simulated, which is handy for previews. */
  onImport?: (rows: ImportRow[], context: ImportContext) => Promise<unknown>
  labels?: Partial<FileUpload05Labels>
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

const defaultLabels: FileUpload05Labels = {
  steps: ['Upload', 'Map columns', 'Review', 'Import'],
  drop: 'Drop a CSV file here',
  browse: 'or press to choose one',
  sample: 'Try the sample file',
  unreadable: 'That file has no rows to import. Check it has a header row and data under it.',
  fileInfo: '{name} · {count} rows',
  column: 'Column in your file',
  skip: 'Don’t import',
  example: 'Example',
  preview: 'Preview',
  required: 'required',
  missing: 'Choose a column for {fields} to continue.',
  back: 'Back',
  next: 'Continue',
  ready: (count) => `${plural(count, 'row', 'rows')} ready`,
  problems: (count) => `${plural(count, 'row', 'rows')} with problems`,
  onlyProblems: 'Only rows with problems',
  row: 'Row',
  empty: 'Missing',
  import: (count) => `Import ${plural(count, 'row', 'rows')}`,
  importing: 'Importing…',
  imported: (count) => `${plural(count, 'contact', 'contacts')} imported`,
  skipped: (count) => `${plural(count, 'row', 'rows')} with problems skipped.`,
  again: 'Import another file',
  failed: 'The import failed. Try again.',
}

const defaultFields: ImportField[] = [
  { key: 'name', label: 'Full name', required: true, aliases: ['name', 'contact'] },
  {
    key: 'email',
    label: 'Email',
    required: true,
    aliases: ['e-mail', 'mail', 'email address'],
    validate: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? undefined : 'Not an email address'),
  },
  { key: 'company', label: 'Company', aliases: ['organization', 'org'] },
  {
    key: 'plan',
    label: 'Plan',
    aliases: ['tier'],
    validate: (v) =>
      ['free', 'pro', 'team'].includes(v.toLowerCase()) ? undefined : 'Use free, pro or team',
  },
]

const defaultSample = `Contact,E-mail,Organization,Tier,Notes
Ada Lovelace,ada@analytical.io,Analytical Engines,pro,Prefers mornings
Grace Hopper,grace@cobol.dev,Navy Labs,team,
Alan Turing,alan@bletchley,Bletchley Park,pro,Typo in domain
"Hamilton, Margaret",margaret@apollo.space,Apollo,team,
Katherine Johnson,katherine@nasa.gov,NASA,free,
,linus@kernel.org,Kernel,pro,No name
Tim Berners-Lee,tim@w3.org,W3C,enterprise,Unknown plan
Barbara Liskov,barbara@mit.edu,MIT,pro,"Says ""hi"""`

/**
 * Splits CSV text into rows of cells: commas, quoted cells with commas, line breaks and doubled
 * quotes inside them, CRLF or LF endings, and a byte order mark. Blank lines are dropped.
 */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  const source = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < source.length; i++) {
    const char = source[i]
    if (quoted) {
      if (char === '"' && source[i + 1] === '"') {
        cell += '"'
        i++
      } else if (char === '"') quoted = false
      else cell += char
    } else if (char === '"') quoted = true
    else if (char === ',') {
      row.push(cell)
      cell = ''
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && source[i + 1] === '\n') i++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else cell += char
  }
  row.push(cell)
  rows.push(row)
  return rows.filter((r) => r.some((c) => c.trim() !== ''))
}

const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '')

/** Guesses which header goes with each field by name, key or alias. */
function guessMapping(headers: string[], fields: ImportField[]) {
  const mapping: Record<string, string> = {}
  for (const field of fields) {
    const names = [field.key, field.label, ...(field.aliases ?? [])].map(normalize)
    const index = headers.findIndex((h) => names.includes(normalize(h)))
    mapping[field.key] = index === -1 ? '' : String(index)
  }
  return mapping
}

function simulate(total: number, { signal, onProgress }: ImportContext) {
  return new Promise<void>((resolve, reject) => {
    let progress = 0
    const id = setInterval(() => {
      progress = Math.min(1, progress + Math.max(0.05, 1 / Math.max(total, 1)))
      onProgress(progress)
      if (progress >= 1) {
        clearInterval(id)
        resolve()
      }
    }, 120)
    signal.addEventListener('abort', () => {
      clearInterval(id)
      reject(signal.reason)
    })
  })
}

interface Checked {
  line: number
  values: ImportRow
  errors: Record<string, string>
}

/**
 * Brings a spreadsheet into your app in four steps: drop a CSV, match its columns to your fields
 * (guessed from the headers, with a live preview), review every row with the problems marked
 * on the cells, then import the rows that pass while a bar follows along. Simulated until you
 * pass `onImport`.
 */
function FileUpload05({
  title = 'Import contacts',
  description = 'Bring your list over from a spreadsheet or another tool.',
  fields = defaultFields,
  sample = defaultSample,
  maxSize = 5 * 1024 * 1024,
  onImport,
  labels: labelsProp,
  className,
  ...props
}: FileUpload05Props) {
  const labels = { ...defaultLabels, ...labelsProp }
  const headingId = React.useId()
  const selectId = React.useId()
  const [step, setStep] = React.useState(0)
  const [file, setFile] = React.useState<{ name: string; rows: string[][] } | null>(null)
  const [mapping, setMapping] = React.useState<Record<string, string>>({})
  const [error, setError] = React.useState<string | null>(null)
  const [onlyProblems, setOnlyProblems] = React.useState(false)
  const [progress, setProgress] = React.useState(0)
  const [importing, setImporting] = React.useState(false)
  const stepHeading = React.useRef<HTMLHeadingElement>(null)
  const moved = React.useRef(false)
  const controller = React.useRef<AbortController | null>(null)
  React.useEffect(() => () => controller.current?.abort(), [])
  // Each step replaces the last, so focus goes to its heading; not on first render.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the step changes
  React.useEffect(() => {
    if (moved.current) stepHeading.current?.focus()
  }, [step])

  const go = (next: number) => {
    moved.current = true
    setError(null)
    setStep(next)
  }

  const load = (name: string, text: string) => {
    const rows = parseCsv(text)
    if (rows.length < 2) {
      setError(labels.unreadable)
      return
    }
    setFile({ name, rows })
    setMapping(guessMapping(rows[0] ?? [], fields))
    go(1)
  }

  const pick = async ([picked]: File[]) => {
    if (!picked) return
    load(picked.name, await picked.text())
  }

  const headers = file?.rows[0] ?? []
  const body = file?.rows.slice(1) ?? []
  const cellOf = (row: string[], key: string) => {
    const index = mapping[key]
    return index ? (row[Number(index)] ?? '').trim() : ''
  }
  const checked: Checked[] = body.map((row, i) => {
    const values: ImportRow = {}
    const errors: Record<string, string> = {}
    for (const field of fields) {
      const value = cellOf(row, field.key)
      values[field.key] = value
      if (!value) {
        if (field.required) errors[field.key] = labels.empty
      } else {
        const problem = field.validate?.(value)
        if (problem) errors[field.key] = problem
      }
    }
    // Line 1 is the header, so the first data row is line 2, as a spreadsheet would number it.
    return { line: i + 2, values, errors }
  })
  const valid = checked.filter((row) => Object.keys(row.errors).length === 0)
  const invalid = checked.length - valid.length
  const missing = fields.filter((f) => f.required && !mapping[f.key])
  const shown = onlyProblems ? checked.filter((row) => Object.keys(row.errors).length) : checked

  const runImport = async () => {
    go(3)
    controller.current?.abort()
    const ctrl = new AbortController()
    controller.current = ctrl
    const { signal } = ctrl
    const onProgress = (p: number) => {
      if (!signal.aborted) setProgress(Math.max(0, Math.min(1, p)))
    }
    const rows = valid.map((row) => row.values)
    setProgress(0)
    setImporting(true)
    try {
      await (onImport
        ? onImport(rows, { signal, onProgress })
        : simulate(rows.length, { signal, onProgress }))
      if (signal.aborted) return
      setProgress(1)
      setImporting(false)
    } catch (err) {
      if (signal.aborted) return
      setImporting(false)
      setError(err instanceof Error && err.message ? err.message : labels.failed)
      setStep(2)
    }
  }

  const reset = () => {
    setFile(null)
    setOnlyProblems(false)
    go(0)
  }

  return (
    <section
      data-slot="block-file-upload-05"
      aria-labelledby={headingId}
      className={cn('@container w-full', className)}
      {...props}
    >
      <div className="mx-auto max-w-4xl px-4 py-12 @md:px-6 @3xl:py-16">
        <div className="rounded-3xl border bg-card p-4 shadow-sm @md:p-6">
          <div className="mb-6 px-1">
            <h2 id={headingId} className="text-subheading">
              {title}
            </h2>
            {description != null && (
              <p className="mt-1 text-muted-foreground text-sm">{description}</p>
            )}
          </div>

          <Stepper
            value={step === 3 && !importing ? 4 : step}
            onValueChange={step < 3 ? go : undefined}
            clickable={step < 3 ? 'complete' : false}
            steps={labels.steps.map((title) => ({ title }))}
            className="mb-6"
          />

          <h3 ref={stepHeading} tabIndex={-1} className="sr-only">
            {labels.steps[step]}
          </h3>

          {error && (
            <p
              role="alert"
              className="mb-4 flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-destructive text-sm"
            >
              <CircleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
              {error}
            </p>
          )}

          {step === 0 && (
            <div className="flex flex-col items-center gap-4">
              <Dropzone
                accept=".csv,text/csv"
                maxSize={maxSize}
                preview={false}
                onFiles={(files) => void pick(files)}
                onRejected={([r]: DropzoneRejection[]) => r && setError(r.message)}
                className="group/drop gap-2 rounded-2xl bg-muted/30 py-12"
              >
                <span className="mb-1 flex size-12 items-center justify-center rounded-full border bg-background shadow-xs transition-transform duration-(--duration-normal,200ms) group-data-[over]/drop:scale-110 motion-reduce:transition-none">
                  <FileSpreadsheetIcon aria-hidden className="size-5 text-muted-foreground" />
                </span>
                <span className="font-medium text-sm">
                  {labels.drop}{' '}
                  <span className="font-normal text-muted-foreground">{labels.browse}</span>
                </span>
              </Dropzone>
              {sample != null && (
                <Button variant="link" size="sm" onClick={() => load('sample.csv', sample)}>
                  {labels.sample}
                </Button>
              )}
            </div>
          )}

          {step === 1 && file && (
            <div className="flex flex-col gap-6">
              <p className="px-1 text-muted-foreground text-sm">
                {labels.fileInfo
                  .replace('{name}', file.name)
                  .replace('{count}', String(body.length))}
              </p>
              <ul className="flex flex-col divide-y rounded-2xl border">
                {fields.map((field) => (
                  <li
                    key={field.key}
                    className="grid gap-2 p-3 @lg:grid-cols-[10rem_minmax(0,1fr)_minmax(0,1fr)] @lg:items-center"
                  >
                    <label htmlFor={`${selectId}-${field.key}`} className="font-medium text-sm">
                      {field.label}
                      {field.required && (
                        <span className="ml-1 font-normal text-muted-foreground text-xs">
                          ({labels.required})
                        </span>
                      )}
                    </label>
                    <NativeSelect
                      id={`${selectId}-${field.key}`}
                      value={mapping[field.key] ?? ''}
                      aria-invalid={
                        error && field.required && !mapping[field.key] ? true : undefined
                      }
                      onChange={(event) =>
                        setMapping((m) => ({ ...m, [field.key]: event.target.value }))
                      }
                      className="w-full"
                    >
                      <option value="">{labels.skip}</option>
                      {headers.map((header, i) => (
                        // biome-ignore lint/suspicious/noArrayIndexKey: headers can repeat; the column index is the identity
                        <option key={i} value={String(i)}>
                          {header || `#${i + 1}`}
                        </option>
                      ))}
                    </NativeSelect>
                    <span className="truncate text-muted-foreground text-sm">
                      <span className="sr-only">{labels.example}: </span>
                      {body[0] ? cellOf(body[0], field.key) || '—' : '—'}
                    </span>
                  </li>
                ))}
              </ul>
              <div>
                <h4 className="mb-2 px-1 font-medium text-muted-foreground text-xs uppercase tracking-wide">
                  {labels.preview}
                </h4>
                <Table>
                  <TableHeader>
                    <TableRow>
                      {fields.map((field) => (
                        <TableHead key={field.key}>{field.label}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {body.slice(0, 3).map((row, i) => (
                      // biome-ignore lint/suspicious/noArrayIndexKey: rows are positions in the file
                      <TableRow key={i}>
                        {fields.map((field) => (
                          <TableCell key={field.key} className="max-w-48 truncate">
                            {cellOf(row, field.key) || (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className="flex justify-between gap-2">
                <Button variant="ghost" onClick={reset}>
                  <ArrowLeftIcon aria-hidden />
                  {labels.back}
                </Button>
                <Button
                  onClick={() =>
                    missing.length
                      ? setError(
                          labels.missing.replace(
                            '{fields}',
                            missing.map((f) => f.label).join(', '),
                          ),
                        )
                      : go(2)
                  }
                >
                  {labels.next}
                </Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3 px-1">
                <p className="flex flex-wrap gap-2 text-sm">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-emerald-700 dark:text-emerald-400">
                    <CircleCheckIcon aria-hidden className="size-3.5" />
                    {labels.ready(valid.length)}
                  </span>
                  {invalid > 0 && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-destructive/10 px-2.5 py-1 text-destructive">
                      <CircleAlertIcon aria-hidden className="size-3.5" />
                      {labels.problems(invalid)}
                    </span>
                  )}
                </p>
                {invalid > 0 && (
                  <label className="flex min-h-9 items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={onlyProblems}
                      onChange={(event) => setOnlyProblems(event.target.checked)}
                      className="size-4 accent-primary"
                    />
                    {labels.onlyProblems}
                  </label>
                )}
              </div>
              <Table containerClassName="max-h-96">
                <TableHeader sticky>
                  <TableRow>
                    <TableHead className="w-14">{labels.row}</TableHead>
                    {fields.map((field) => (
                      <TableHead key={field.key}>{field.label}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {shown.map((row) => (
                    <TableRow
                      key={row.line}
                      data-invalid={Object.keys(row.errors).length ? '' : undefined}
                      className="data-[invalid]:bg-destructive/5"
                    >
                      <TableCell className="text-muted-foreground tabular-nums">
                        {row.line}
                      </TableCell>
                      {fields.map((field) => {
                        const problem = row.errors[field.key]
                        return (
                          <TableCell
                            key={field.key}
                            className={cn('max-w-48 align-top', problem && 'text-destructive')}
                          >
                            <span className="block truncate">{row.values[field.key] || '—'}</span>
                            {problem && (
                              <span className="mt-0.5 flex items-center gap-1 text-xs">
                                <CircleAlertIcon aria-hidden className="size-3 shrink-0" />
                                {problem}
                              </span>
                            )}
                          </TableCell>
                        )
                      })}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <div className="flex justify-between gap-2">
                <Button variant="ghost" onClick={() => go(1)}>
                  <ArrowLeftIcon aria-hidden />
                  {labels.back}
                </Button>
                <Button disabled={valid.length === 0} onClick={() => void runImport()}>
                  {labels.import(valid.length)}
                </Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="flex flex-col items-center gap-4 py-8 text-center">
              {!importing && (
                <CircleCheckIcon
                  aria-hidden
                  className="size-12 text-emerald-600 duration-(--duration-slow,300ms) animate-in zoom-in-50 motion-reduce:animate-none dark:text-emerald-400"
                />
              )}
              <div role="status">
                {importing ? (
                  <p className="font-medium text-sm">{labels.importing}</p>
                ) : (
                  <>
                    <p className="font-semibold text-lg">{labels.imported(valid.length)}</p>
                    {invalid > 0 && (
                      <p className="mt-1 text-muted-foreground text-sm">
                        {labels.skipped(invalid)}
                      </p>
                    )}
                  </>
                )}
              </div>
              {importing ? (
                <>
                  <Progress
                    value={Math.round(progress * 100)}
                    aria-label={labels.importing}
                    className="h-2 max-w-sm"
                  />
                  <p className="text-muted-foreground text-xs tabular-nums">
                    {Math.round(progress * 100)}%
                  </p>
                </>
              ) : (
                <Button variant="outline" onClick={reset}>
                  {labels.again}
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export { FileUpload05 }
