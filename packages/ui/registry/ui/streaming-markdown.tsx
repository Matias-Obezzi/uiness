'use client'

import * as React from 'react'
import { CodeBlock } from '@/components/ui/code-block'
import { cn } from '@/lib/utils'

export type MarkdownInline =
  | { type: 'text'; text: string }
  | { type: 'code'; text: string }
  | { type: 'strong' | 'em'; children: MarkdownInline[] }
  /** `href` is `null` while the address is still arriving, and for addresses that are not safe. */
  | { type: 'link'; href: string | null; children: MarkdownInline[] }

export type MarkdownAlign = 'left' | 'center' | 'right' | null

export type MarkdownBlock =
  | { type: 'heading'; level: 1 | 2 | 3 | 4 | 5 | 6; children: MarkdownInline[] }
  | { type: 'paragraph'; children: MarkdownInline[] }
  /** `open` while the closing fence has not arrived yet. */
  | { type: 'code'; language: string; text: string; open: boolean }
  | { type: 'list'; ordered: boolean; start: number; items: MarkdownBlock[][] }
  | { type: 'blockquote'; children: MarkdownBlock[] }
  | { type: 'table'; align: MarkdownAlign[]; head: MarkdownInline[][]; rows: MarkdownInline[][][] }
  | { type: 'hr' }

/** Only these schemes become links; anything else (`javascript:`, relative paths) stays text. */
export function safeHref(url: string): string | null {
  try {
    const parsed = new URL(url.trim())
    return ['http:', 'https:', 'mailto:'].includes(parsed.protocol) ? parsed.href : null
  } catch {
    return null
  }
}

const PUNCT = /[!-/:-@[-`{-~]/
const SPACE = /\s/
const WORD = /[\p{L}\p{N}]/u

/** Length of the run of `char` starting at `at`. */
function runAt(src: string, at: number, char: string) {
  let end = at
  while (src[end] === char) end++
  return end - at
}

/** Where a code span opened by `ticks` backticks closes, or -1. */
function codeClose(src: string, from: number, ticks: number) {
  let at = src.indexOf('`', from)
  while (at !== -1) {
    const run = runAt(src, at, '`')
    if (run === ticks) return at
    at = src.indexOf('`', at + run)
  }
  return -1
}

/**
 * Where emphasis made of `size` copies of `char` closes, or -1. Code spans are skipped, and a
 * closer has text right before it. A longer run closes with its last characters, so `***a***`
 * reads as strong around emphasis.
 */
function emphasisClose(src: string, from: number, char: string, size: number) {
  let at = from
  while (at < src.length) {
    const c = src[at] as string
    if (c === '\\') {
      at += 2
      continue
    }
    if (c === '`') {
      const run = runAt(src, at, '`')
      const end = codeClose(src, at + run, run)
      at = end === -1 ? at + run : end + run
      continue
    }
    if (c === char) {
      const run = runAt(src, at, char)
      const fits = size === 2 ? run >= 2 : run % 2 === 1
      const before = src[at - 1]
      const after = src[at + run]
      const flanked = at > from && before !== undefined && !SPACE.test(before)
      // Underscores inside a word, like snake_case, are not emphasis.
      const wordy = char === '_' && after !== undefined && WORD.test(after)
      if (fits && flanked && !wordy) return at + run - size
      at += run
      continue
    }
    at++
  }
  return -1
}

/** Where the bracket or parenthesis opened just before `from` closes, or -1. */
function matching(src: string, from: number, open: string, close: string) {
  let depth = 1
  for (let at = from; at < src.length; at++) {
    const c = src[at]
    if (c === '\\') at++
    else if (c === open) depth++
    else if (c === close && --depth === 0) return at
  }
  return -1
}

/**
 * Bold, italic, inline code and links. With `partial`, the text may stop in the middle of a
 * marker: an unclosed `**` or backtick already styles what follows, a link shows its text
 * while its address is still arriving, and a lone marker at the very end is held back.
 * Without it, unclosed markers are plain characters, as they are in finished markdown.
 */
export function parseInline(src: string, partial = false): MarkdownInline[] {
  const out: MarkdownInline[] = []
  let text = ''
  const flush = () => {
    if (text) out.push({ type: 'text', text })
    text = ''
  }
  let at = 0
  while (at < src.length) {
    const c = src[at] as string
    const next = src[at + 1]

    if (c === '\\') {
      if (next !== undefined && PUNCT.test(next)) {
        text += next
        at += 2
      } else {
        if (next !== undefined || !partial) text += c
        at++
      }
      continue
    }

    if (c === '`') {
      const run = runAt(src, at, '`')
      const end = codeClose(src, at + run, run)
      if (end !== -1 || partial) {
        flush()
        let code = src.slice(at + run, end === -1 ? undefined : end)
        if (code.length > 2 && code.startsWith(' ') && code.endsWith(' ')) code = code.slice(1, -1)
        if (code) out.push({ type: 'code', text: code })
        if (end === -1) break
        at = end + run
        continue
      }
      text += '`'.repeat(run)
      at += run
      continue
    }

    if (c === '*' || c === '_') {
      const run = runAt(src, at, c)
      const after = src[at + run]
      const before = src[at - 1]
      const opens =
        after !== undefined &&
        !SPACE.test(after) &&
        !(c === '_' && before !== undefined && WORD.test(before))
      if (after === undefined && partial) break
      if (opens) {
        const size = run >= 2 ? 2 : 1
        const end = emphasisClose(src, at + size, c, size)
        if (end !== -1 || partial) {
          flush()
          const inner = src.slice(at + size, end === -1 ? undefined : end)
          out.push({
            type: size === 2 ? 'strong' : 'em',
            children: parseInline(inner, end === -1),
          })
          if (end === -1) break
          at = end + size
          continue
        }
      }
      text += c.repeat(run)
      at += run
      continue
    }

    if (c === '[') {
      const close = matching(src, at + 1, '[', ']')
      if (close === -1) {
        if (!partial) {
          text += c
          at++
          continue
        }
        // `[text` still arriving: show the text, hold back the bracket.
        flush()
        out.push(...parseInline(src.slice(at + 1), true))
        break
      }
      const label = src.slice(at + 1, close)
      if (src[close + 1] === '(') {
        const end = matching(src, close + 2, '(', ')')
        if (end !== -1 || partial) {
          flush()
          // A title after the address, `(url "title")`, is dropped; `<...>` may hold spaces.
          const raw = src.slice(close + 2, end === -1 ? undefined : end).trim()
          const url = raw.startsWith('<')
            ? raw.slice(1, raw.indexOf('>') === -1 ? undefined : raw.indexOf('>'))
            : (raw.split(/\s+/)[0] ?? '')
          out.push({
            type: 'link',
            href: end === -1 ? null : safeHref(url),
            children: parseInline(label),
          })
          if (end === -1) break
          at = end + 1
          continue
        }
      } else if (partial && close === src.length - 1) {
        flush()
        out.push({ type: 'link', href: null, children: parseInline(label) })
        break
      }
      // shortcut: reference links (`[text][id]`) stay text; add them if models start using them.
      text += c
      at++
      continue
    }

    text += c
    at++
  }
  flush()
  return out
}

const FENCE = /^( {0,3})(`{3,}|~{3,})[ \t]*([^\s`]*)[^`]*$/
const HEADING = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?(?:[ \t]+#+)?[ \t]*$/
const HR = /^ {0,3}([-*_])(?: *\1){2,} *$/
const QUOTE = /^ {0,3}> ?/
const LIST = /^( {0,3})([-*+]|\d{1,9}[.)])( +|$)/
const SEPARATOR = /^ {0,3}\|? *:?-+:? *(?:\| *:?-+:? *)*\|? *$/
/** The start of a marker that cannot be told apart yet, like `-` before its space or `` `` ``. */
const PENDING = /^ {0,3}(?:[-*_+]{1,2}|>|#{1,6}|`{1,2}|~{1,2}|\d{1,9}[.)]?)? *$/

/** A table's separator row; it needs a pipe, or `---` would be one. */
const isSeparator = (line: string | undefined) => line?.includes('|') && SEPARATOR.test(line)
const indentOf = (line: string) => line.length - line.trimStart().length
const startsBlock = (line: string) =>
  FENCE.test(line) || HEADING.test(line) || HR.test(line) || QUOTE.test(line) || LIST.test(line)

/** Table cells, without the pipes at the edges. An escaped `\|` stays in the cell. */
function cells(line: string) {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/(?<!\\)\|$/, '')
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim().replace(/\\\|/g, '|'))
}

function parseLines(lines: string[], partial: boolean): MarkdownBlock[] {
  const blocks: MarkdownBlock[] = []
  // Only the last line of a stream can be cut off in the middle of a marker.
  const pending = (k: number) =>
    partial && k === lines.length - 1 && PENDING.test(lines[k] as string)
  let i = 0
  while (i < lines.length) {
    const line = lines[i] as string
    if (!line.trim()) {
      i++
      continue
    }
    if (pending(i)) break

    const fence = FENCE.exec(line)
    if (fence) {
      const [, indent = '', marks = '', language = ''] = fence
      const closer = new RegExp(`^ {0,3}${marks[0] === '`' ? '`' : '~'}{${marks.length},} *$`)
      const body: string[] = []
      let open = true
      for (i++; i < lines.length; i++) {
        const l = lines[i] as string
        if (closer.test(l)) {
          open = false
          i++
          break
        }
        body.push(l.slice(Math.min(indent.length, indentOf(l))))
      }
      blocks.push({ type: 'code', language, text: body.join('\n'), open })
      continue
    }

    const heading = HEADING.exec(line)
    if (heading) {
      i++
      const level = (heading[1] as string).length as 1 | 2 | 3 | 4 | 5 | 6
      blocks.push({
        type: 'heading',
        level,
        children: parseInline(heading[2] ?? '', partial && i >= lines.length),
      })
      continue
    }

    if (HR.test(line)) {
      i++
      blocks.push({ type: 'hr' })
      continue
    }

    if (QUOTE.test(line)) {
      const body: string[] = []
      while (i < lines.length && QUOTE.test(lines[i] as string)) {
        body.push((lines[i] as string).replace(QUOTE, ''))
        i++
      }
      blocks.push({ type: 'blockquote', children: parseLines(body, partial && i >= lines.length) })
      continue
    }

    const first = LIST.exec(line)
    if (first) {
      const ordered = /\d/.test(first[2] as string)
      const items: MarkdownBlock[][] = []
      while (i < lines.length) {
        const m = LIST.exec(lines[i] as string)
        if (!m || /\d/.test(m[2] as string) !== ordered || pending(i)) break
        const markerIndent = (m[1] as string).length
        const gap = (m[3] as string).length
        const contentIndent =
          markerIndent + (m[2] as string).length + (gap === 0 || gap > 4 ? 1 : gap)
        const body = [(lines[i] as string).slice(contentIndent)]
        let next = false
        for (i++; i < lines.length; i++) {
          const l = lines[i] as string
          if (!l.trim()) {
            let k = i
            while (k < lines.length && !(lines[k] as string).trim()) k++
            const after = lines[k]
            if (after !== undefined && indentOf(after) > markerIndent) {
              body.push(...lines.slice(i, k).map(() => ''))
              i = k - 1
              continue
            }
            // A blank line between two items of the same list keeps them in one list.
            const sibling = after === undefined ? null : LIST.exec(after)
            if (sibling && /\d/.test(sibling[2] as string) === ordered) {
              i = k
              next = true
            }
            break
          }
          // Deeper lines belong to the item; models indent nested lists by 2 or 4 alike.
          const ind = indentOf(l)
          if (ind > markerIndent) body.push(l.slice(Math.min(ind, contentIndent)))
          else if (LIST.test(l) || startsBlock(l) || pending(i)) {
            next = true
            break
          } else body.push(l)
        }
        items.push(parseLines(body, partial && i >= lines.length))
        if (!next) break
      }
      if (items.length)
        blocks.push({
          type: 'list',
          ordered,
          start: ordered ? Number.parseInt(first[2] as string, 10) : 1,
          items,
        })
      continue
    }

    // A table starts at a row with pipes over a separator row. While streaming, a row that
    // starts with a pipe is taken for a header before its separator arrives.
    const sep = lines[i + 1]
    const isLast = (k: number) => partial && k >= lines.length - 1
    if (
      line.includes('|') &&
      (isSeparator(sep) ||
        (line.trimStart().startsWith('|') &&
          (isLast(i) || (isLast(i + 1) && /^ {0,3}\|?[ :|-]*$/.test(sep ?? '')))))
    ) {
      const head = cells(line)
      const align: MarkdownAlign[] = head.map((_, c) => {
        const spec = sep !== undefined && isSeparator(sep) ? (cells(sep)[c] ?? '') : ''
        if (spec.startsWith(':') && spec.endsWith(':')) return 'center'
        if (spec.endsWith(':')) return 'right'
        return spec.startsWith(':') ? 'left' : null
      })
      i += 2
      const rows: MarkdownInline[][][] = []
      while (
        i < lines.length &&
        (lines[i] as string).trim() &&
        (lines[i] as string).includes('|')
      ) {
        const tail = partial && i === lines.length - 1
        rows.push(cells(lines[i] as string).map((cell) => parseInline(cell, tail)))
        i++
      }
      blocks.push({
        type: 'table',
        align,
        head: head.map((cell) => parseInline(cell, isLast(i - 2) && rows.length === 0)),
        rows,
      })
      continue
    }

    const body = [line.trim()]
    for (i++; i < lines.length; i++) {
      const l = lines[i] as string
      const tableNext = l.includes('|') && isSeparator(lines[i + 1])
      if (!l.trim() || startsBlock(l) || pending(i) || tableNext) break
      body.push(l.trim())
    }
    // shortcut: setext headings (`Title` over `---`) read as a paragraph and a rule; models write `#`.
    blocks.push({
      type: 'paragraph',
      children: parseInline(body.join('\n'), partial && i >= lines.length),
    })
  }
  return blocks
}

/**
 * Markdown to blocks. With `partial`, the text is taken to be cut off at its end, as it is
 * while a model streams it, so half written syntax renders as what it is becoming.
 */
export function parseMarkdown(source: string, partial = false): MarkdownBlock[] {
  return parseLines(source.replace(/\r\n?/g, '\n').split('\n'), partial)
}

// New words start transparent and fade in. Words already shown keep their element (their
// keys are positions), so only the ones that just arrived animate.
const FADE =
  'transition-opacity duration-500 ease-out starting:opacity-0 motion-reduce:transition-none'

function Words({ text, animate }: { text: string; animate: boolean }) {
  if (!animate) return text
  return text.split(/(\s+)/).map((word, i) =>
    !word || SPACE.test(word) ? (
      word
    ) : (
      // biome-ignore lint/suspicious/noArrayIndexKey: words are positional, so arrived words keep their element
      <span key={i} className={FADE}>
        {word}
      </span>
    ),
  )
}

function Inline({ nodes, animate }: { nodes: MarkdownInline[]; animate: boolean }) {
  return nodes.map((node, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: inline pieces are positional
    <React.Fragment key={i}>{inlineNode(node, animate)}</React.Fragment>
  ))
}

function inlineNode(node: MarkdownInline, animate: boolean) {
  switch (node.type) {
    case 'text':
      return <Words text={node.text} animate={animate} />
    case 'code':
      return (
        <code
          className={cn('rounded bg-muted px-1 py-0.5 font-mono text-[0.9em]', animate && FADE)}
        >
          {node.text}
        </code>
      )
    case 'strong':
      return (
        <strong className="font-semibold">
          <Inline nodes={node.children} animate={animate} />
        </strong>
      )
    case 'em':
      return (
        <em>
          <Inline nodes={node.children} animate={animate} />
        </em>
      )
    case 'link':
      // Without an address it stays an `<a>` all the same, so its text keeps its element
      // when the address arrives instead of fading in a second time.
      return (
        <a
          href={node.href ?? undefined}
          target={node.href ? '_blank' : undefined}
          rel={node.href ? 'noopener noreferrer' : undefined}
          className={cn(
            node.href &&
              'rounded-sm font-medium text-primary underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
          )}
        >
          <Inline nodes={node.children} animate={animate} />
        </a>
      )
  }
}

const headingClass = {
  1: 'text-2xl font-semibold tracking-tight',
  2: 'text-xl font-semibold tracking-tight',
  3: 'text-lg font-semibold',
  4: 'text-base font-semibold',
  5: 'text-sm font-semibold',
  6: 'text-sm font-semibold text-muted-foreground',
} as const

const alignClass = { left: 'text-left', center: 'text-center', right: 'text-right' } as const

function Blocks({ blocks, animate }: { blocks: MarkdownBlock[]; animate: boolean }) {
  return blocks.map((block, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: blocks are positional; a block that changes type remounts
    <Block key={`${i}-${block.type}`} block={block} animate={animate} />
  ))
}

function Block({ block, animate }: { block: MarkdownBlock; animate: boolean }) {
  switch (block.type) {
    case 'heading': {
      if (block.children.length === 0) return null
      const Tag = `h${block.level}` as const
      return (
        <Tag className={cn('mt-2 first:mt-0', headingClass[block.level])}>
          <Inline nodes={block.children} animate={animate} />
        </Tag>
      )
    }
    case 'paragraph':
      return (
        <p>
          <Inline nodes={block.children} animate={animate} />
        </p>
      )
    case 'code':
      return (
        <CodeBlock
          code={block.text}
          language={block.language || undefined}
          // A fence still streaming stays open; it would otherwise fold away as it grows.
          maxLines={block.open ? false : undefined}
        />
      )
    case 'list': {
      const List = block.ordered ? 'ol' : 'ul'
      return (
        <List
          start={block.ordered && block.start !== 1 ? block.start : undefined}
          className={cn(
            'flex flex-col gap-1 pl-6 marker:text-muted-foreground',
            block.ordered ? 'list-decimal' : 'list-disc',
          )}
        >
          {block.items.map((item, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: items are positional
            <li key={i} className="pl-1 [&>*+*]:mt-1.5">
              <Blocks blocks={item} animate={animate} />
            </li>
          ))}
        </List>
      )
    }
    case 'blockquote':
      return (
        <blockquote className="flex flex-col gap-2 border-l-2 pl-4 text-muted-foreground">
          <Blocks blocks={block.children} animate={animate} />
        </blockquote>
      )
    case 'table':
      return (
        <div
          // biome-ignore lint/a11y/noNoninteractiveTabindex: a table that scrolls sideways has to be reachable by keyboard
          tabIndex={0}
          className="overflow-x-auto rounded-lg border outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                {block.head.map((cell, c) => (
                  <th
                    // biome-ignore lint/suspicious/noArrayIndexKey: columns are positional
                    key={c}
                    scope="col"
                    className={cn(
                      'border-b bg-muted/50 px-3 py-2 text-left font-medium',
                      alignClass[block.align[c] ?? 'left'],
                    )}
                  >
                    <Inline nodes={cell} animate={animate} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, r) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: rows are positional
                <tr key={r} className="border-b last:border-0">
                  {block.head.map((_, c) => (
                    <td
                      // biome-ignore lint/suspicious/noArrayIndexKey: columns are positional
                      key={c}
                      className={cn('px-3 py-2', alignClass[block.align[c] ?? 'left'])}
                    >
                      {row[c] && <Inline nodes={row[c]} animate={animate} />}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    case 'hr':
      return <hr className="border-border" />
  }
}

export interface StreamingMarkdownProps extends Omit<React.ComponentProps<'div'>, 'children'> {
  /** The markdown so far. Pass the whole text each time a chunk arrives, not only the chunk. */
  children: string
  /**
   * The text is still arriving: half written syntax at its end renders as what it is becoming,
   * and new words fade in. Turn it off once the reply is done.
   */
  streaming?: boolean
}

/**
 * Markdown that arrives in chunks from a model. An unclosed code fence is already a code block,
 * an unclosed `**` already bold, and a link shows its text while its address is typed, so the
 * reply never flashes raw syntax. Words already on screen keep their elements; only new ones
 * fade in. It builds React elements (no HTML strings), and only http, https and mailto
 * addresses become links, opened in a new tab.
 */
function StreamingMarkdown({
  children,
  streaming = false,
  className,
  ...props
}: StreamingMarkdownProps) {
  // shortcut: parses the whole text on each chunk, fine for chat replies; cache closed blocks if documents get long.
  const blocks = React.useMemo(() => parseMarkdown(children, streaming), [children, streaming])
  return (
    <div
      data-slot="streaming-markdown"
      aria-busy={streaming || undefined}
      className={cn('flex min-w-0 flex-col gap-3 text-sm leading-relaxed', className)}
      {...props}
    >
      <Blocks blocks={blocks} animate={streaming} />
    </div>
  )
}

export { StreamingMarkdown }
