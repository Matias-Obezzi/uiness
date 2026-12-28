/** A piece of a file: where it starts and ends, and its text. */
export interface Span {
  start: number
  end: number
  value: string
  /** For class attributes, the tag they sit on and where it opens. */
  tag?: string
  tagAt?: number
}

/** One file, read once and handed to every rule. */
export interface Source {
  file: string
  text: string
  /** The text with comments blanked out, same length, so indexes still match. */
  code: string
  /** Class attribute values, `@apply` lines and the other string literals: where classes live. */
  classes: Span[]
  /** Words a visitor reads: string literals with a space in them, JSX and HTML text, MDX prose. */
  texts: Span[]
  css: boolean
}

/** A class name with its variants split off: `md:hover:bg-white` has base `bg-white`. */
export interface Token {
  value: string
  base: string
  variants: string[]
  index: number
}

const blank = (s: string) => s.replace(/[^\n]/g, ' ')

/** Where the string that opens at `i` closes, or -1 when it is not a string after all. */
function stringEnd(text: string, i: number, quote: string): number {
  for (let j = i + 1; j < text.length; j++) {
    const c = text[j]
    if (c === '\\') j++
    else if (c === quote) return j
    // A quote with no partner on its line is an apostrophe in JSX text or prose, not a string.
    else if (c === '\n' && quote !== '`') return -1
    else if (quote === '`' && c === '$' && text[j + 1] === '{') {
      let depth = 1
      for (j += 2; j < text.length && depth > 0; j++) {
        const d = text[j]
        if (d === '{') depth++
        else if (d === '}') depth--
        else if (d === '`' || d === '"' || d === "'") {
          const end = stringEnd(text, j, d)
          if (end > 0) j = end
        }
      }
      j--
    }
  }
  return -1
}

/** Blanks comments and collects string literals. Not a parser: it is tuned to read UI code. */
function scan(text: string, css: boolean) {
  const strings: Span[] = []
  let code = ''
  let last = 0
  let i = 0
  const skip = (end: number) => {
    code += text.slice(last, i) + blank(text.slice(i, end))
    last = i = end
  }
  while (i < text.length) {
    const c = text[i]
    const d = text[i + 1]
    if (c === '/' && d === '*') {
      const end = text.indexOf('*/', i + 2)
      skip(end < 0 ? text.length : end + 2)
    } else if (!css && c === '/' && d === '/' && text[i - 1] !== ':') {
      // `://` is a URL in JSX text, not a comment.
      const end = text.indexOf('\n', i)
      skip(end < 0 ? text.length : end)
    } else if (c === '<' && text.startsWith('<!--', i)) {
      const end = text.indexOf('-->', i)
      skip(end < 0 ? text.length : end + 3)
    } else if (c === '"' || c === "'" || c === '`') {
      const end = stringEnd(text, i, c)
      if (end < 0) i++
      else {
        strings.push({ start: i + 1, end, value: text.slice(i + 1, end) })
        i = end + 1
      }
    } else i++
  }
  return { code: code + text.slice(last), strings }
}

/** The value of a `{...}` attribute, braces balanced, strings skipped. */
function braceEnd(code: string, i: number): number {
  let depth = 0
  for (let j = i; j < code.length; j++) {
    const c = code[j]
    if (c === '{') depth++
    else if (c === '}' && --depth === 0) return j
    else if (c === '"' || c === "'" || c === '`') {
      const end = stringEnd(code, j, c)
      if (end > 0) j = end
    }
  }
  return -1
}

function tagBefore(code: string, at: number) {
  const open = code.lastIndexOf('<', at)
  const tag = open < 0 ? undefined : /^<([A-Za-z][\w.:-]*)/.exec(code.slice(open, open + 64))?.[1]
  return tag ? { tag, tagAt: open } : {}
}

function classAttributes(code: string): Span[] {
  const out: Span[] = []
  const re = /(?:\bclass(?:Name)?|\bclass:list|:class)\s*=\s*/g
  for (let m = re.exec(code); m; m = re.exec(code)) {
    const at = m.index + m[0].length
    const q = code[at]
    let end = -1
    if (q === '"' || q === "'") end = code.indexOf(q, at + 1)
    else if (q === '{') end = braceEnd(code, at)
    if (end < 0) continue
    out.push({
      start: at + 1,
      end,
      value: code.slice(at + 1, end),
      ...tagBefore(code, m.index),
    })
    re.lastIndex = end
  }
  return out
}

const inside = (spans: Span[], i: number) => spans.some((s) => i >= s.start && i < s.end)

export function parse(file: string, text: string): Source {
  const css = /\.css$/i.test(file)
  const mdx = /\.mdx$/i.test(file)
  const { code, strings } = scan(text, css)
  const attrs = css ? [] : classAttributes(code)
  const apply = [...code.matchAll(/@apply\s+([^;}]+)/g)].map((m) => {
    const start = (m.index ?? 0) + m[0].length - (m[1] ?? '').length
    return { start, end: start + (m[1] ?? '').length, value: m[1] ?? '' }
  })
  const loose = strings.filter((s) => !inside(attrs, s.start))
  const texts: Span[] = css ? [] : loose.filter((s) => /\s/.test(s.value.trim()))
  if (mdx) {
    // Prose outside code fences, line by line.
    let fenced = false
    let at = 0
    for (const line of code.split('\n')) {
      if (/^\s*(```|~~~)/.test(line)) fenced = !fenced
      else if (!fenced && !/^\s*(import|export)\s/.test(line)) {
        texts.push({ start: at, end: at + line.length, value: line })
      }
      at += line.length + 1
    }
  } else if (!css) {
    // `=>` and `->` are arrows, and text with `;` or `=` is code between generics, not JSX text.
    for (const m of code.matchAll(
      /(?<![=-])>([^<>{};=]*[A-Za-z★\p{Extended_Pictographic}][^<>{};=]*)</gu,
    )) {
      const start = (m.index ?? 0) + 1
      texts.push({ start, end: start + (m[1] ?? '').length, value: m[1] ?? '' })
    }
  }
  return { file, text, code, classes: [...attrs, ...apply, ...loose], texts, css }
}

const STOP = new Set([' ', '\t', '\n', '\r', '"', "'", '`', '{', '}', '(', ')', ','])

/** The class names in a span, brackets kept whole: `shadow-[0_0_8px_rgb(0,0,0)]` is one token. */
export function tokens(span: Span): Token[] {
  const out: Token[] = []
  const v = span.value
  let i = 0
  while (i < v.length) {
    if (STOP.has(v[i] as string)) {
      i++
      continue
    }
    const start = i
    let depth = 0
    while (i < v.length && (depth > 0 || !STOP.has(v[i] as string))) {
      if (v[i] === '[') depth++
      else if (v[i] === ']') depth--
      i++
    }
    const value = v.slice(start, i)
    const parts: string[] = []
    let from = 0
    depth = 0
    for (let j = 0; j < value.length; j++) {
      if (value[j] === '[') depth++
      else if (value[j] === ']') depth--
      else if (value[j] === ':' && depth === 0) {
        parts.push(value.slice(from, j))
        from = j + 1
      }
    }
    const base = value.slice(from).replace(/^!|!$/g, '')
    out.push({ value, base, variants: parts, index: span.start + start })
  }
  return out
}

/** Line and column, both from 1, of each index. */
export function locator(text: string) {
  const starts = [0]
  for (let i = 0; i < text.length; i++) if (text[i] === '\n') starts.push(i + 1)
  return (index: number) => {
    let lo = 0
    let hi = starts.length - 1
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1
      if ((starts[mid] as number) <= index) lo = mid
      else hi = mid - 1
    }
    return { line: lo + 1, column: index - (starts[lo] as number) + 1 }
  }
}

/**
 * `slop-lint-disable-next-line <ids>` turns rules off for the next line, `slop-lint-disable <ids>`
 * for the file. No ids means every rule. Any comment syntax works: only the words are read.
 */
export function suppressions(text: string) {
  const file = new Set<string>()
  const lines = new Map<number, Set<string>>()
  const at = locator(text)
  for (const m of text.matchAll(/slop-lint-disable(-next-line)?(?![\w-])([^\n]*)/g)) {
    const rest = (m[2] ?? '').split(/\*\/|-->|\s--\s/)[0] ?? ''
    const ids = rest.split(/[\s,]+/).filter((w) => /^[a-z][a-z0-9-]*$/.test(w))
    const set = m[1] ? new Set<string>() : file
    for (const id of ids.length ? ids : ['*']) set.add(id)
    if (m[1]) lines.set(at(m.index ?? 0).line + 1, set)
  }
  return (ruleId: string, line: number) => {
    const set = lines.get(line)
    return file.has('*') || file.has(ruleId) || !!set?.has('*') || !!set?.has(ruleId)
  }
}
