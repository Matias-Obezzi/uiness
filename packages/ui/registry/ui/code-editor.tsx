'use client'

import * as React from 'react'
import { useLabels } from '@/lib/labels'
import { cn } from '@/lib/utils'

export interface CodeEditorLabels {
  /** Name of the field when no `aria-label` or `aria-labelledby` is given. */
  editor: string
  /** Read out with the field, so keyboard users know how to leave it. */
  hint: string
}

export const defaultCodeEditorLabels: CodeEditorLabels = {
  editor: 'Code editor',
  hint: 'Tab indents. Press Escape, then Tab, to move on.',
}

export type CodeEditorLanguage = 'js' | 'jsx' | 'ts' | 'tsx' | 'json' | 'css' | 'html'

export type TokenType = 'comment' | 'string' | 'keyword' | 'number' | 'property'

export interface Token {
  /** `null` for plain text. */
  type: TokenType | null
  text: string
}

const JS_KEYWORDS =
  'as async await break case catch class const continue debugger default delete do else enum export extends false finally for from function get if implements import in instanceof interface let new null of private protected public readonly return satisfies set static super switch this throw true try type typeof undefined var void while with yield'

// One pattern per language. Each named group is a token type; the first that matches wins.
const RULES: Record<'js' | 'json' | 'css' | 'html', RegExp> = {
  js: new RegExp(
    [
      String.raw`(?<comment>\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))`,
      String.raw`(?<string>\`(?:\\[\s\S]|[^\\\`])*\`?|"(?:\\.|[^\\"\n])*"?|'(?:\\.|[^\\'\n])*'?)`,
      String.raw`(?<keyword>\b(?:${JS_KEYWORDS.split(' ').join('|')})\b)`,
      String.raw`(?<number>\b(?:0[xob][\da-f_]+|\d[\d_]*(?:\.\d+)?(?:e[+-]?\d+)?n?)\b)`,
      String.raw`(?<property>(?<=\.)[A-Za-z_$][\w$]*)`,
    ].join('|'),
    'gi',
  ),
  json: new RegExp(
    [
      String.raw`(?<property>"(?:\\.|[^\\"\n])*"(?=\s*:))`,
      String.raw`(?<string>"(?:\\.|[^\\"\n])*"?)`,
      String.raw`(?<keyword>\b(?:true|false|null)\b)`,
      String.raw`(?<number>-?\b\d+(?:\.\d+)?(?:e[+-]?\d+)?\b)`,
    ].join('|'),
    'gi',
  ),
  css: new RegExp(
    [
      String.raw`(?<comment>\/\*[\s\S]*?(?:\*\/|$))`,
      String.raw`(?<string>"(?:\\.|[^\\"\n])*"?|'(?:\\.|[^\\'\n])*'?)`,
      String.raw`(?<keyword>@[\w-]+|!important)`,
      // A name followed by a colon and a value, not a selector like a:hover {.
      String.raw`(?<property>-{0,2}[a-z][\w-]*(?=\s*:(?!:)[^{]*?(?:;|\}|$)))`,
      String.raw`(?<number>#[\da-f]{3,8}\b|-?\b\d*\.?\d+(?:[a-z]+|%)?)`,
    ].join('|'),
    'gi',
  ),
  html: new RegExp(
    [
      String.raw`(?<comment><!--[\s\S]*?(?:-->|$))`,
      String.raw`(?<keyword><\/?[a-z][\w-]*|\/?>)`,
      String.raw`(?<property>[\w:@.-]+(?==))`,
      `(?<string>"[^"]*"?|'[^']*'?)`,
    ].join('|'),
    'gi',
  ),
}

const FAMILY: Record<CodeEditorLanguage, keyof typeof RULES> = {
  js: 'js',
  jsx: 'js',
  ts: 'js',
  tsx: 'js',
  json: 'json',
  css: 'css',
  html: 'html',
}

/** Split code into colored tokens. A small regex tokenizer: enough to read by, not a parser. */
function tokenize(code: string, language: CodeEditorLanguage): Token[] {
  const tokens: Token[] = []
  let last = 0
  for (const match of code.matchAll(RULES[FAMILY[language]])) {
    const type = Object.entries(match.groups ?? {}).find(([, text]) => text !== undefined)?.[0]
    if (!type || !match[0]) continue
    if (match.index > last) tokens.push({ type: null, text: code.slice(last, match.index) })
    tokens.push({ type: type as TokenType, text: match[0] })
    last = match.index + match[0].length
  }
  if (last < code.length) tokens.push({ type: null, text: code.slice(last) })
  return tokens
}

/** The text and its selection, what every editing command takes and returns. */
export interface EditorState {
  value: string
  start: number
  end: number
}

const INDENT = '  '
const PAIRS: Record<string, string> = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'", '`': '`' }
const CLOSERS = new Set([')', ']', '}', '"', "'", '`'])

/** Start of the line holding `index`. */
function lineStart(value: string, index: number) {
  return value.lastIndexOf('\n', index - 1) + 1
}

/** Each line the selection touches, as [start, end]. A selection ending at a line's start leaves that line out. */
function touchedLines({ value, start, end }: EditorState): [number, number][] {
  const last = end > start && value[end - 1] === '\n' ? end - 1 : end
  const lines: [number, number][] = []
  let at = lineStart(value, start)
  while (true) {
    const nl = value.indexOf('\n', at)
    const stop = nl === -1 ? value.length : nl
    lines.push([at, stop])
    if (nl === -1 || nl >= last) return lines
    at = nl + 1
  }
}

/**
 * Apply edits, each [position, characters to remove, text to insert], in order and not
 * overlapping, and carry the selection along.
 */
function applyEdits(state: EditorState, edits: [number, number, string][]): EditorState {
  let { value, start, end } = state
  // From the last one back, so the earlier positions stay right.
  for (const [at, remove, insert] of [...edits].reverse()) {
    value = value.slice(0, at) + insert + value.slice(at + remove)
    const move = (p: number) =>
      p <= at ? p : p < at + remove ? at + insert.length : p - remove + insert.length
    start = move(start)
    end = move(end)
  }
  return { value, start, end }
}

/** Tab: a selection across lines indents each line; otherwise it types the indent. */
function indent(state: EditorState): EditorState {
  const { value, start, end } = state
  if (!value.slice(start, end).includes('\n')) {
    const caret = start + INDENT.length
    return { value: value.slice(0, start) + INDENT + value.slice(end), start: caret, end: caret }
  }
  return applyEdits(
    state,
    touchedLines(state).map(([at]) => [at, 0, INDENT]),
  )
}

/** Shift+Tab: take up to one indent off the start of every touched line. */
function outdent(state: EditorState): EditorState {
  return applyEdits(
    state,
    touchedLines(state).map(([at]) => {
      const lead = /^ */.exec(state.value.slice(at))?.[0].length ?? 0
      return [at, state.value[at] === '\t' ? 1 : Math.min(INDENT.length, lead), '']
    }),
  )
}

const COMMENTS: Record<CodeEditorLanguage, [open: string, close: string] | null> = {
  js: ['// ', ''],
  jsx: ['// ', ''],
  ts: ['// ', ''],
  tsx: ['// ', ''],
  json: null,
  css: ['/* ', ' */'],
  html: ['<!-- ', ' -->'],
}

/**
 * Cmd/Ctrl+/: comment out the touched lines, or uncomment them when all already are. CSS and
 * HTML have no line comments, so each line is wrapped. JSON has no comments: returns `null`.
 */
function toggleComment(state: EditorState, language: CodeEditorLanguage): EditorState | null {
  const marks = COMMENTS[language]
  if (!marks) return null
  const [open, close] = marks
  const lines = touchedLines(state)
    .map(([at, stop]) => ({ at, stop, text: state.value.slice(at, stop) }))
    .filter((line) => line.text.trim())
  if (!lines.length) return state
  const leadOf = (text: string) => text.length - text.trimStart().length
  const commented = lines.every((line) => line.text.trimStart().startsWith(open.trim()))
  const column = Math.min(...lines.map((line) => leadOf(line.text)))
  const edits: [number, number, string][] = []
  for (const { at, stop, text } of lines) {
    if (!commented) {
      edits.push([at + column, 0, open])
      if (close) edits.push([stop, 0, close])
      continue
    }
    const lead = leadOf(text)
    edits.push([at + lead, text.startsWith(open, lead) ? open.length : open.trim().length, ''])
    const trimmed = text.trimEnd()
    const cut = trimmed.endsWith(close)
      ? close.length
      : close && trimmed.endsWith(close.trim())
        ? close.trim().length
        : 0
    if (cut) edits.push([at + trimmed.length - cut, cut, ''])
  }
  return applyEdits(state, edits)
}

/**
 * Typing a bracket or quote. An opener with text selected wraps it; with none it inserts the
 * pair. Typing a closer right before the same closer steps over it. Quotes next to a word
 * stay single, so "don't" types normally. Returns `null` to let the key type as usual.
 */
function autoClose(state: EditorState, char: string): EditorState | null {
  const { value, start, end } = state
  const after = value[end] ?? ''
  const before = value[start - 1] ?? ''
  if (start === end && CLOSERS.has(char) && after === char) {
    return { value, start: start + 1, end: start + 1 }
  }
  const close = PAIRS[char]
  if (!close) return null
  if (start !== end) {
    return {
      value: value.slice(0, start) + char + value.slice(start, end) + close + value.slice(end),
      start: start + 1,
      end: end + 1,
    }
  }
  if (close === char && (/\w/.test(before) || /\w/.test(after))) return null
  if (/\w/.test(after)) return null
  return {
    value: value.slice(0, start) + char + close + value.slice(end),
    start: start + 1,
    end: start + 1,
  }
}

/** Backspace between an empty pair, like `(|)`, removes both. */
function deletePair(state: EditorState): EditorState | null {
  const { value, start, end } = state
  if (start !== end || !start || PAIRS[value[start - 1] ?? ''] !== value[start]) return null
  return {
    value: value.slice(0, start - 1) + value.slice(start + 1),
    start: start - 1,
    end: start - 1,
  }
}

/**
 * Enter keeps the line's indent. Between a bracket pair, like `{|}`, it opens an indented line
 * and moves the closer below it.
 */
function newline(state: EditorState): EditorState {
  const { value, start, end } = state
  const at = lineStart(value, start)
  const lead = /^[ \t]*/.exec(value.slice(at, start))?.[0] ?? ''
  const opener = value[start - 1] ?? ''
  if ('([{'.includes(opener) && opener && PAIRS[opener] === value[end]) {
    const inner = `\n${lead}${INDENT}`
    const caret = start + inner.length
    return {
      value: `${value.slice(0, start)}${inner}\n${lead}${value.slice(end)}`,
      start: caret,
      end: caret,
    }
  }
  const caret = start + 1 + lead.length
  return { value: `${value.slice(0, start)}\n${lead}${value.slice(end)}`, start: caret, end: caret }
}

const TOKEN_CLASS: Record<TokenType, string> = {
  comment: 'text-muted-foreground italic',
  string: 'text-emerald-700 dark:text-emerald-400',
  keyword: 'text-violet-700 dark:text-violet-400',
  number: 'text-amber-700 dark:text-amber-400',
  property: 'text-sky-700 dark:text-sky-400',
}

// Pixels per line and the vertical padding, shared by the text, the colors and the line marker.
const LINE = 24
const PAD = 12

export interface CodeEditorProps
  extends Omit<React.ComponentProps<'textarea'>, 'value' | 'defaultValue' | 'onChange'> {
  value: string
  onChange: (value: string) => void
  /** Colors and comment style. Default `ts`. */
  language?: CodeEditorLanguage
  /** Words to use instead of the English ones. A `LabelsProvider` sets them for the whole app. */
  labels?: Partial<CodeEditorLabels>
}

// shortcut: not Monaco or CodeMirror; no folding, autocomplete, multiple cursors or long-file virtualization. Reach for one of those when files get big or the editor is the product.
/**
 * A light code editor: a plain textarea with transparent text over a colored copy of the same
 * code, so typing, selection, undo and mobile keyboards all stay the browser's own.
 */
function CodeEditor({
  value,
  onChange,
  language = 'ts',
  labels: labelsProp,
  className,
  onKeyDown,
  onSelect,
  onBlur,
  readOnly,
  disabled,
  'aria-describedby': describedBy,
  ...props
}: CodeEditorProps) {
  const labels = useLabels('code-editor', defaultCodeEditorLabels, labelsProp)
  const hintId = React.useId()
  const textareaRef = React.useRef<HTMLTextAreaElement>(null)
  // Escape lets the next Tab leave the field instead of indenting, so the keyboard is never trapped.
  const tabLeaves = React.useRef(false)
  // Where to put the selection after React writes a value the browser did not type itself.
  const pending = React.useRef<[number, number] | null>(null)
  const [line, setLine] = React.useState<number | null>(null)

  const lines = React.useMemo(() => {
    const out: Token[][] = [[]]
    for (const token of tokenize(value, language)) {
      token.text.split('\n').forEach((text, i) => {
        if (i > 0) out.push([])
        if (text) out[out.length - 1]?.push({ type: token.type, text })
      })
    }
    return out
  }, [value, language])

  React.useLayoutEffect(() => {
    const el = textareaRef.current
    if (!el || !pending.current || el.value !== value) return
    el.setSelectionRange(...pending.current)
    pending.current = null
  }, [value])

  const apply = (next: EditorState | null, e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!next) return
    e.preventDefault()
    const el = e.currentTarget
    if (next.value !== value) {
      // Replace only what changed, through the browser's own typing, so Undo still works.
      let from = 0
      while (from < value.length && value[from] === next.value[from]) from++
      let tail = 0
      while (
        tail < value.length - from &&
        tail < next.value.length - from &&
        value[value.length - 1 - tail] === next.value[next.value.length - 1 - tail]
      ) {
        tail++
      }
      el.setSelectionRange(from, value.length - tail)
      const typed =
        typeof document.execCommand === 'function' &&
        document.execCommand('insertText', false, next.value.slice(from, next.value.length - tail))
      if (!typed || el.value !== next.value) {
        pending.current = [next.start, next.end]
        onChange(next.value)
        return
      }
    }
    el.setSelectionRange(next.start, next.end)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    onKeyDown?.(e)
    const leaves = tabLeaves.current
    tabLeaves.current = e.key === 'Escape'
    if (e.defaultPrevented || readOnly || disabled || e.nativeEvent.isComposing) return
    const el = e.currentTarget
    const state = { value, start: el.selectionStart, end: el.selectionEnd }
    const mod = e.metaKey || e.ctrlKey
    if (e.key === 'Tab' && !mod && !e.altKey) {
      if (!leaves) apply(e.shiftKey ? outdent(state) : indent(state), e)
    } else if (mod && e.key === '/') {
      apply(toggleComment(state, language), e)
    } else if (mod || e.altKey) {
      return
    } else if (e.key === 'Enter' && !e.shiftKey) {
      apply(newline(state), e)
    } else if (e.key === 'Backspace') {
      apply(deletePair(state), e)
    } else if (e.key.length === 1) {
      apply(autoClose(state, e.key), e)
    }
  }

  const gutter = `${String(lines.length).length}ch`

  return (
    <div
      data-slot="code-editor"
      className={cn(
        'relative flex min-w-0 overflow-auto rounded-lg border border-input bg-background font-mono text-[13px] leading-6 shadow-xs transition-[color,box-shadow] dark:bg-input/30',
        'focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50',
        disabled && 'opacity-50',
        className,
      )}
    >
      <div
        aria-hidden
        data-slot="code-editor-gutter"
        className="sticky left-0 z-(--z-raised,10) h-max min-h-full shrink-0 select-none border-r bg-background pr-3 pl-4 text-right text-muted-foreground tabular-nums"
        style={{ paddingBlock: PAD }}
      >
        {lines.map((_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: line numbers are positional
          <div key={i} className={cn(i === line && 'text-foreground')} style={{ width: gutter }}>
            {i + 1}
          </div>
        ))}
      </div>
      {/* At least as wide as the longest line, so the textarea on top covers every character. */}
      <div className="relative min-w-max flex-1">
        {line !== null && (
          <div
            aria-hidden
            data-slot="code-editor-line"
            className="pointer-events-none absolute inset-x-0 bg-primary/[0.06] dark:bg-primary/10"
            style={{ top: PAD + line * LINE, height: LINE }}
          />
        )}
        <pre
          aria-hidden
          className="relative m-0 whitespace-pre pr-4 pl-3 font-[inherit]"
          style={{ paddingBlock: PAD }}
        >
          <code className="font-[inherit]">
            {lines.map((tokens, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: lines are positional
              <span key={i} className="block">
                {tokens.length
                  ? tokens.map((token, j) =>
                      token.type ? (
                        // biome-ignore lint/suspicious/noArrayIndexKey: tokens are positional
                        <span key={j} className={TOKEN_CLASS[token.type]}>
                          {token.text}
                        </span>
                      ) : (
                        token.text
                      ),
                    )
                  : ' '}
              </span>
            ))}
          </code>
        </pre>
        <textarea
          ref={textareaRef}
          data-slot="code-editor-input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onSelect={(e) => {
            onSelect?.(e)
            const el = e.currentTarget
            setLine(el.value.slice(0, el.selectionStart).split('\n').length - 1)
          }}
          onBlur={(e) => {
            onBlur?.(e)
            setLine(null)
          }}
          readOnly={readOnly}
          disabled={disabled}
          aria-label={props['aria-labelledby'] ? undefined : (props['aria-label'] ?? labels.editor)}
          aria-describedby={[describedBy, hintId].filter(Boolean).join(' ')}
          aria-multiline
          wrap="off"
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          className="absolute inset-0 resize-none overflow-hidden whitespace-pre bg-transparent pr-4 pl-3 font-[inherit] text-transparent caret-foreground outline-none selection:bg-primary/20 selection:text-transparent placeholder:text-muted-foreground disabled:cursor-not-allowed"
          style={{ paddingBlock: PAD }}
          {...props}
        />
      </div>
      <span id={hintId} className="sr-only">
        {labels.hint}
      </span>
    </div>
  )
}

export { autoClose, CodeEditor, deletePair, indent, newline, outdent, toggleComment, tokenize }
