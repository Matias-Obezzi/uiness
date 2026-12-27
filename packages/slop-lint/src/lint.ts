import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { type Rule, rules, type Severity } from './rules'
import { locator, parse, suppressions } from './scan'

export interface Finding {
  ruleId: string
  severity: Severity
  message: string
  /** A path relative to `cwd` with forward slashes, or the URL in render mode. */
  file: string
  line?: number
  column?: number
  /** Render mode: the viewport width and the element at fault. */
  width?: number
  selector?: string
}

export interface LintOptions {
  /** Only these rules. */
  rules?: string[]
  /** Every rule but these. */
  ignoreRules?: string[]
  /** Globs to skip, on top of the defaults and `.slop-lintignore`. */
  ignore?: string[]
  cwd?: string
}

export const EXTENSIONS = /\.(tsx|jsx|ts|js|mjs|cjs|html|vue|svelte|astro|css|mdx)$/i

export const DEFAULT_IGNORE = [
  'node_modules',
  'dist',
  'build',
  'out',
  'coverage',
  '.git',
  '.next',
  '.nuxt',
  '.output',
  '.svelte-kit',
  '.astro',
  '.turbo',
  '.vercel',
  '.cache',
  '*.min.*',
  '*.d.ts',
  '*.test.*',
  '*.spec.*',
]

/** `**`, `*`, `?` and `{a,b}`, as a regular expression over a path with forward slashes. */
export function globToRegExp(glob: string): RegExp {
  let re = ''
  let braces = 0
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i] as string
    if (c === '*' && glob[i + 1] === '*') {
      const slash = glob[i + 2] === '/'
      re += slash ? '(?:.*/)?' : '.*'
      i += slash ? 2 : 1
    } else if (c === '*') re += '[^/]*'
    else if (c === '?') re += '[^/]'
    else if (c === '{') {
      braces++
      re += '(?:'
    } else if (c === '}' && braces > 0) {
      braces--
      re += ')'
    } else if (c === ',' && braces > 0) re += '|'
    else re += c.replace(/[.+^$()|[\]\\]/g, '\\$&')
  }
  return new RegExp(`^${re}$`)
}

/** A pattern without a slash matches any file or folder name, one with a slash the path. */
function ignorer(patterns: string[]) {
  const compiled = patterns
    .map((p) => p.trim().replace(/\/$/, ''))
    .filter((p) => p && !p.startsWith('#'))
    .map((p) => ({ anchored: p.includes('/'), re: globToRegExp(p.replace(/^\//, '')) }))
  return (path: string) => {
    const names = path.split('/')
    return compiled.some(({ anchored, re }) =>
      anchored
        ? re.test(path) || names.some((_, i) => re.test(names.slice(0, i + 1).join('/')))
        : names.some((n) => re.test(n)),
    )
  }
}

const slash = (p: string) => p.split('\\').join('/')

/** The files to lint under the given paths, directories and globs. */
export function collectFiles(paths: string[], options: LintOptions = {}): string[] {
  const cwd = options.cwd ?? process.cwd()
  const ignoreFile = join(cwd, '.slop-lintignore')
  const ignored = ignorer([
    ...DEFAULT_IGNORE,
    ...(existsSync(ignoreFile) ? readFileSync(ignoreFile, 'utf8').split(/\r?\n/) : []),
    ...(options.ignore ?? []),
  ])
  const out = new Set<string>()
  const walk = (dir: string, accept: (rel: string) => boolean) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name)
      const rel = slash(relative(cwd, full))
      if (ignored(rel)) continue
      if (entry.isDirectory()) walk(full, accept)
      else if (entry.isFile() && EXTENSIONS.test(entry.name) && accept(rel)) out.add(rel)
    }
  }
  for (const raw of paths.length ? paths : ['.']) {
    const path = slash(raw)
    if (/[*?{]/.test(path)) {
      const parts = path.split('/')
      const fixed =
        parts
          .slice(
            0,
            parts.findIndex((p) => /[*?{]/.test(p)),
          )
          .join('/') || '.'
      const re = globToRegExp(slash(relative(cwd, resolve(cwd, path))))
      if (existsSync(resolve(cwd, fixed))) walk(resolve(cwd, fixed), (rel) => re.test(rel))
    } else {
      const full = resolve(cwd, path)
      if (!existsSync(full)) throw new Error(`No such file or folder: ${raw}`)
      if (statSync(full).isDirectory()) walk(full, () => true)
      else out.add(slash(relative(cwd, full)))
    }
  }
  return [...out].sort()
}

/** The rules left after `rules` and `ignoreRules`. Throws on an id that does not exist. */
export function selectRules(options: LintOptions = {}, kind: Rule['kind'] = 'source'): Rule[] {
  for (const id of [...(options.rules ?? []), ...(options.ignoreRules ?? [])]) {
    if (!rules.some((r) => r.id === id)) throw new Error(`Unknown rule: ${id}`)
  }
  return rules.filter(
    (r) =>
      r.kind === kind &&
      (!options.rules?.length || options.rules.includes(r.id)) &&
      !options.ignoreRules?.includes(r.id),
  )
}

/** Lints one file's text. */
export function lintText(text: string, file = 'input.tsx', options: LintOptions = {}): Finding[] {
  const source = parse(file, text)
  const at = locator(text)
  const off = suppressions(text)
  const seen = new Set<string>()
  const out: Finding[] = []
  for (const rule of selectRules(options)) {
    for (const hit of rule.check?.(source) ?? []) {
      const key = `${rule.id}:${hit.index}`
      if (seen.has(key)) continue
      seen.add(key)
      const { line, column } = at(hit.index)
      if (off(rule.id, line)) continue
      out.push({
        ruleId: rule.id,
        severity: rule.severity,
        message: hit.message ?? rule.message,
        file,
        line,
        column,
      })
    }
  }
  return out.sort((a, b) => (a.line ?? 0) - (b.line ?? 0) || (a.column ?? 0) - (b.column ?? 0))
}

/**
 * Lints files (paths, folders or globs; `.` by default) or a piece of text:
 * `lint(['src'])`, `lint({ text, file: 'page.tsx' })`.
 */
export function lint(
  input: string[] | { text: string; file?: string },
  options: LintOptions = {},
): Finding[] {
  if (!Array.isArray(input)) return lintText(input.text, input.file, options)
  const cwd = options.cwd ?? process.cwd()
  return collectFiles(input, options).flatMap((file) =>
    lintText(readFileSync(join(cwd, file), 'utf8'), file, options),
  )
}
