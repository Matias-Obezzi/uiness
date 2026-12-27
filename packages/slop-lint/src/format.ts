import type { Finding } from './lint'
import { rules } from './rules'

export type Format = 'text' | 'json' | 'github' | 'sarif'

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

const where = (f: Finding) => (f.width ? `${f.file} at ${f.width}px` : f.file)

/** Grouped by file, one line per finding, and a summary. Colored only when `color` is on. */
export function formatText(findings: Finding[], color = false): string {
  const paint = (code: number) => (s: string) => (color ? `\x1b[${code}m${s}\x1b[0m` : s)
  const [red, yellow, dim, bold] = [paint(31), paint(33), paint(2), paint(1)]
  if (!findings.length) return 'No slop found.\n'
  const groups = new Map<string, Finding[]>()
  for (const f of findings) groups.set(where(f), [...(groups.get(where(f)) ?? []), f])
  let out = ''
  for (const [file, list] of groups) {
    out += `\n${bold(file)}\n`
    const pos = list.map((f) => (f.line ? `${f.line}:${f.column}` : ''))
    const pad = Math.max(...pos.map((p) => p.length))
    list.forEach((f, i) => {
      const sev = f.severity === 'error' ? red('error') : yellow('warn ')
      out += `  ${dim((pos[i] ?? '').padEnd(pad))}  ${sev}  ${f.message}  ${dim(f.ruleId)}\n`
    })
  }
  const errors = findings.filter((f) => f.severity === 'error').length
  const warnings = findings.length - errors
  const summary = `${plural(findings.length, 'problem')} (${plural(errors, 'error')}, ${plural(warnings, 'warning')})`
  return `${out}\n${errors ? red(bold(summary)) : yellow(bold(summary))}\n`
}

export const formatJson = (findings: Finding[]) => `${JSON.stringify(findings, null, 2)}\n`

const escapeData = (s: string) => s.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A')
const escapeProperty = (s: string) => escapeData(s).replace(/:/g, '%3A').replace(/,/g, '%2C')

/** GitHub Actions workflow commands: each finding becomes an annotation on the pull request. */
export function formatGithub(findings: Finding[]): string {
  return findings
    .map((f) => {
      const props = [
        f.line ? `file=${escapeProperty(f.file)}` : '',
        f.line ? `line=${f.line}` : '',
        f.column ? `col=${f.column}` : '',
        `title=${escapeProperty(`slop-lint ${f.ruleId}`)}`,
      ].filter(Boolean)
      const message = f.line ? f.message : `${f.message} (${where(f)})`
      return `::${f.severity === 'error' ? 'error' : 'warning'} ${props.join(',')}::${escapeData(message)}\n`
    })
    .join('')
}

/** SARIF 2.1.0, the format GitHub code scanning reads. */
export function formatSarif(findings: Finding[]): string {
  const used = rules.filter((r) => findings.some((f) => f.ruleId === r.id))
  const sarif = {
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    version: '2.1.0',
    runs: [
      {
        tool: {
          driver: {
            name: 'slop-lint',
            informationUri: 'https://uiness.vercel.app/docs/slop-lint',
            rules: used.map((r) => ({
              id: r.id,
              shortDescription: { text: r.title },
              fullDescription: { text: r.message },
              helpUri: r.url,
              defaultConfiguration: { level: r.severity === 'error' ? 'error' : 'warning' },
            })),
          },
        },
        results: findings.map((f) => ({
          ruleId: f.ruleId,
          ruleIndex: used.findIndex((r) => r.id === f.ruleId),
          level: f.severity === 'error' ? 'error' : 'warning',
          message: { text: f.line ? f.message : `${f.message} (${where(f)})` },
          locations: [
            {
              physicalLocation: {
                artifactLocation: { uri: f.file },
                ...(f.line ? { region: { startLine: f.line, startColumn: f.column ?? 1 } } : {}),
              },
            },
          ],
        })),
      },
    ],
  }
  return `${JSON.stringify(sarif, null, 2)}\n`
}

export function format(findings: Finding[], kind: Format = 'text', color = false): string {
  if (kind === 'json') return formatJson(findings)
  if (kind === 'github') return formatGithub(findings)
  if (kind === 'sarif') return formatSarif(findings)
  return formatText(findings, color)
}
