import { parseArgs } from 'node:util'
import { type Format, format } from './format'
import { type Finding, lint, selectRules } from './lint'
import { RenderSetupError, renderPage } from './render'
import { rules } from './rules'

const HELP = `Usage: slop-lint [paths, folders or globs...] [options]

Finds the patterns that make AI-generated interfaces look alike.

Options:
  --format <text|json|github|sarif>  Output format (text)
  --rule <id>                        Only this rule (repeat for more)
  --ignore-rule <id>                 Skip this rule (repeat for more)
  --ignore <glob>                    Skip matching files (repeat for more)
  --max-warnings <n>                 Fail when there are more warnings than this
  --render <url>                     Open the page in Chromium and check its layout
  --widths <list>                    Widths for --render (360,768,1280)
  --browser <path>                   Chromium or Chrome to use for --render
  --list-rules                       Print the rules and exit
  -h, --help                         Print this help

Exit codes: 0 clean, 1 errors or too many warnings, 2 bad usage.
`

export interface Io {
  stdout: { write(s: string): unknown; isTTY?: boolean }
  stderr: { write(s: string): unknown }
  cwd?: string
}

/** The command line, minus the process: returns the exit code. */
export async function main(
  argv: string[],
  io: Io = { stdout: process.stdout, stderr: process.stderr },
): Promise<number> {
  let args: ReturnType<typeof parse>
  try {
    args = parse(argv)
  } catch (error) {
    io.stderr.write(`${(error as Error).message}\n\n${HELP}`)
    return 2
  }
  const { values, positionals } = args
  if (values.help) {
    io.stdout.write(HELP)
    return 0
  }
  if (values['list-rules']) {
    for (const r of rules)
      io.stdout.write(`${r.id.padEnd(20)} ${r.severity.padEnd(5)} ${r.kind.padEnd(6)} ${r.title}\n`)
    return 0
  }
  const kind = values.format as Format
  if (!['text', 'json', 'github', 'sarif'].includes(kind)) {
    io.stderr.write(`Unknown format: ${kind}\n`)
    return 2
  }
  const maxWarnings =
    values['max-warnings'] === undefined ? Infinity : Number(values['max-warnings'])
  const widths = values.widths.split(',').map(Number)
  if (Number.isNaN(maxWarnings) || widths.some((w) => !(w > 0))) {
    io.stderr.write('--max-warnings and --widths take numbers\n')
    return 2
  }
  const options = {
    rules: values.rule,
    ignoreRules: values['ignore-rule'],
    ignore: values.ignore,
    cwd: io.cwd,
  }
  const findings: Finding[] = []
  try {
    if (positionals.length || !values.render) findings.push(...lint(positionals, options))
    if (values.render) {
      const keep = new Set(selectRules(options, 'render').map((r) => r.id))
      const found = await renderPage(values.render, { widths, browser: values.browser })
      findings.push(...found.filter((f) => keep.has(f.ruleId)))
    }
  } catch (error) {
    io.stderr.write(`${(error as Error).message}\n`)
    return error instanceof RenderSetupError ||
      /^(Unknown rule|No such)/.test((error as Error).message)
      ? 2
      : 1
  }
  io.stdout.write(format(findings, kind, kind === 'text' && !!io.stdout.isTTY))
  const errors = findings.filter((f) => f.severity === 'error').length
  return errors > 0 || findings.length - errors > maxWarnings ? 1 : 0
}

function parse(argv: string[]) {
  return parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      format: { type: 'string', default: 'text' },
      rule: { type: 'string', multiple: true },
      'ignore-rule': { type: 'string', multiple: true },
      ignore: { type: 'string', multiple: true },
      'max-warnings': { type: 'string' },
      render: { type: 'string' },
      widths: { type: 'string', default: '360,768,1280' },
      browser: { type: 'string' },
      'list-rules': { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  })
}
