import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  type MarkdownBlock,
  parseInline,
  parseMarkdown,
  StreamingMarkdown,
  safeHref,
} from './streaming-markdown'

const text = (t: string) => ({ type: 'text', text: t })

describe('parseInline', () => {
  it('reads bold, italic, code and links', () => {
    expect(parseInline('a **b** *c* `d` [e](https://e.com)')).toEqual([
      text('a '),
      { type: 'strong', children: [text('b')] },
      text(' '),
      { type: 'em', children: [text('c')] },
      text(' '),
      { type: 'code', text: 'd' },
      text(' '),
      { type: 'link', href: 'https://e.com/', children: [text('e')] },
    ])
  })

  it('nests emphasis, and reads *** as strong around emphasis', () => {
    expect(parseInline('*a **b** c*')).toEqual([
      { type: 'em', children: [text('a '), { type: 'strong', children: [text('b')] }, text(' c')] },
    ])
    expect(parseInline('***x***')).toEqual([
      { type: 'strong', children: [{ type: 'em', children: [text('x')] }] },
    ])
    expect(parseInline('__a__ _b_')).toEqual([
      { type: 'strong', children: [text('a')] },
      text(' '),
      { type: 'em', children: [text('b')] },
    ])
  })

  it('leaves snake_case, spaced stars, escapes and code contents alone', () => {
    expect(parseInline('snake_case_name')).toEqual([text('snake_case_name')])
    expect(parseInline('2 * 3 * 4')).toEqual([text('2 * 3 * 4')])
    expect(parseInline('\\*not\\* \\[x]')).toEqual([text('*not* [x]')])
    expect(parseInline('`a*b*` and ``x ` y``')).toEqual([
      { type: 'code', text: 'a*b*' },
      text(' and '),
      { type: 'code', text: 'x ` y' },
    ])
    expect(parseInline('*a `*` b*')).toEqual([
      { type: 'em', children: [text('a '), { type: 'code', text: '*' }, text(' b')] },
    ])
  })

  it('keeps unclosed markers as text once the text is finished', () => {
    expect(parseInline('a **b')).toEqual([text('a **b')])
    expect(parseInline('a `b')).toEqual([text('a `b')])
    expect(parseInline('[a](https://x')).toEqual([text('[a](https://x')])
    expect(parseInline('[a] b')).toEqual([text('[a] b')])
  })

  it('styles what follows an unclosed marker while it streams', () => {
    expect(parseInline('a **bo', true)).toEqual([
      text('a '),
      { type: 'strong', children: [text('bo')] },
    ])
    expect(parseInline('a **b *c', true)).toEqual([
      text('a '),
      { type: 'strong', children: [text('b '), { type: 'em', children: [text('c')] }] },
    ])
    expect(parseInline('run `npm i', true)).toEqual([text('run '), { type: 'code', text: 'npm i' }])
  })

  it('holds back a marker at the very end, before anything follows it', () => {
    expect(parseInline('Hello *', true)).toEqual([text('Hello ')])
    expect(parseInline('Hello **', true)).toEqual([text('Hello ')])
    expect(parseInline('Hello `', true)).toEqual([text('Hello ')])
    expect(parseInline('Hello \\', true)).toEqual([text('Hello ')])
    expect(parseInline('Hello [', true)).toEqual([text('Hello ')])
  })

  it('shows a link’s text while its address is typed, without an address yet', () => {
    expect(parseInline('see [the do', true)).toEqual([text('see '), text('the do')])
    expect(parseInline('see [the docs]', true)).toEqual([
      text('see '),
      { type: 'link', href: null, children: [text('the docs')] },
    ])
    expect(parseInline('see [the docs](https://exa', true)).toEqual([
      text('see '),
      { type: 'link', href: null, children: [text('the docs')] },
    ])
    expect(parseInline('see [the docs](https://example.com) now', true)).toEqual([
      text('see '),
      { type: 'link', href: 'https://example.com/', children: [text('the docs')] },
      text(' now'),
    ])
  })

  it('reads titles and angle brackets in addresses, and keeps unsafe ones from linking', () => {
    expect(parseInline('[a](<https://x.com/a b> "T")')[0]).toMatchObject({
      href: 'https://x.com/a%20b',
    })
    expect(parseInline('[a](https://x.com "Title")')[0]).toMatchObject({ href: 'https://x.com/' })
    expect(parseInline('[a](javascript:alert(1))')).toEqual([
      { type: 'link', href: null, children: [text('a')] },
    ])
  })
})

describe('safeHref', () => {
  it('allows http, https and mailto only', () => {
    expect(safeHref('https://a.com')).toBe('https://a.com/')
    expect(safeHref('http://a.com/x?y=1')).toBe('http://a.com/x?y=1')
    expect(safeHref('mailto:a@b.com')).toBe('mailto:a@b.com')
    expect(safeHref('javascript:alert(1)')).toBeNull()
    expect(safeHref(' JaVaScRiPt:alert(1)')).toBeNull()
    expect(safeHref('data:text/html,hi')).toBeNull()
    expect(safeHref('/relative')).toBeNull()
    expect(safeHref('')).toBeNull()
  })
})

const types = (blocks: MarkdownBlock[]) => blocks.map((b) => b.type)

describe('parseMarkdown', () => {
  it('reads headings, paragraphs, rules and quotes', () => {
    const blocks = parseMarkdown(
      '# Title #\n\nOne\nline two\n\n---\n\n> quoted\n> more\n\n###### six',
    )
    expect(types(blocks)).toEqual(['heading', 'paragraph', 'hr', 'blockquote', 'heading'])
    expect(blocks[0]).toEqual({ type: 'heading', level: 1, children: [text('Title')] })
    expect(blocks[1]).toEqual({ type: 'paragraph', children: [text('One\nline two')] })
    expect(blocks[3]).toEqual({
      type: 'blockquote',
      children: [{ type: 'paragraph', children: [text('quoted\nmore')] }],
    })
    expect(blocks[4]).toMatchObject({ level: 6 })
    expect(types(parseMarkdown('#hashtag'))).toEqual(['paragraph'])
  })

  it('reads code fences with their language, keeping markdown inside as text', () => {
    const blocks = parseMarkdown('```ts\nconst a = **1**\n\n# not a heading\n```\nafter')
    expect(blocks).toEqual([
      { type: 'code', language: 'ts', text: 'const a = **1**\n\n# not a heading', open: false },
      { type: 'paragraph', children: [text('after')] },
    ])
    expect(parseMarkdown('~~~~\n~~~\n~~~~')[0]).toMatchObject({ text: '~~~', open: false })
  })

  it('keeps an unclosed fence as an open code block', () => {
    expect(parseMarkdown('Look:\n```py\nprint(1)\n', true)).toEqual([
      { type: 'paragraph', children: [text('Look:')] },
      { type: 'code', language: 'py', text: 'print(1)\n', open: true },
    ])
    expect(parseMarkdown('```\n-', true)[0]).toMatchObject({ text: '-', open: true })
  })

  it('reads bullet and ordered lists, with their start and nested lists', () => {
    const [list] = parseMarkdown('3. one\n4. two\n   - a\n   - b\n5. three')
    expect(list).toMatchObject({ type: 'list', ordered: true, start: 3 })
    if (list?.type !== 'list') throw new Error('not a list')
    expect(list.items).toHaveLength(3)
    expect(list.items[1]).toEqual([
      { type: 'paragraph', children: [text('two')] },
      {
        type: 'list',
        ordered: false,
        start: 1,
        items: [
          [{ type: 'paragraph', children: [text('a')] }],
          [{ type: 'paragraph', children: [text('b')] }],
        ],
      },
    ])
  })

  it('takes nested lists indented by two or four, and loose items, as one list', () => {
    const [two] = parseMarkdown('1. one\n  - a\n2. two')
    expect(two?.type === 'list' && two.items.length).toBe(2)
    const [four] = parseMarkdown('- one\n    - a\n        - deep\n- two')
    if (four?.type !== 'list') throw new Error('not a list')
    expect(four.items).toHaveLength(2)
    expect(types(four.items[0] ?? [])).toEqual(['paragraph', 'list'])
    const loose = parseMarkdown('- a\n\n- b\n\n  more of b\n\nafter')
    expect(types(loose)).toEqual(['list', 'paragraph'])
    expect(loose[0]?.type === 'list' && loose[0].items[1]?.length).toBe(2)
    expect(types(parseMarkdown('- a\n1. b'))).toEqual(['list', 'list'])
  })

  it('carries a lazy line into the item and lets a list interrupt a paragraph', () => {
    const [list] = parseMarkdown('- one\ncontinued')
    expect(list?.type === 'list' && list.items[0]).toEqual([
      { type: 'paragraph', children: [text('one\ncontinued')] },
    ])
    expect(types(parseMarkdown('Steps:\n- a\n- b'))).toEqual(['paragraph', 'list'])
  })

  it('reads tables with alignment, escaped pipes and short rows', () => {
    const [table] = parseMarkdown(
      '| Name | Qty | Note |\n|:--|--:|:-:|\n| **a** | 1 | x \\| y |\n| b | 2 |\n\nafter',
    )
    expect(table).toMatchObject({ type: 'table', align: ['left', 'right', 'center'] })
    if (table?.type !== 'table') throw new Error('not a table')
    expect(table.head).toEqual([[text('Name')], [text('Qty')], [text('Note')]])
    expect(table.rows[0]).toEqual([
      [{ type: 'strong', children: [text('a')] }],
      [text('1')],
      [text('x | y')],
    ])
    expect(table.rows[1]).toHaveLength(2)
    expect(types(parseMarkdown('a | b\n--|--\n1 | 2'))).toEqual(['table'])
    expect(types(parseMarkdown('Text\n| a | b |\n|---|---|'))).toEqual(['paragraph', 'table'])
  })

  it('does not take a line with a pipe for a table without a separator', () => {
    expect(types(parseMarkdown('use a | b here'))).toEqual(['paragraph'])
    expect(types(parseMarkdown('| a | b |'))).toEqual(['paragraph'])
  })

  it('shows a table header while its separator streams in', () => {
    expect(parseMarkdown('| a | b |', true)[0]).toMatchObject({
      type: 'table',
      head: [[text('a')], [text('b')]],
      rows: [],
    })
    expect(parseMarkdown('| a | b |\n|--', true)[0]).toMatchObject({ type: 'table', rows: [] })
    expect(parseMarkdown('| a | b |\n|---|---|\n| 1 | **tw', true)[0]).toMatchObject({
      rows: [[[text('1')], [{ type: 'strong', children: [text('tw')] }]]],
    })
    expect(types(parseMarkdown('use a | b', true))).toEqual(['paragraph'])
  })

  it('holds back a last line that is only the start of a marker', () => {
    for (const tail of ['-', '- ', '--', '*', '1.', '1', '#', '##', '>', '`', '``', '~~']) {
      expect(types(parseMarkdown(`Intro\n${tail}`, true))).toEqual(['paragraph'])
    }
    expect(types(parseMarkdown('Intro\n---', true))).toEqual(['paragraph', 'hr'])
    expect(types(parseMarkdown('Intro\n-', false))).toEqual(['paragraph', 'list'])
    const [list] = parseMarkdown('- a\n- ', true)
    expect(list?.type === 'list' && list.items).toHaveLength(1)
    const [nested] = parseMarkdown('- a\n  -', true)
    expect(nested?.type === 'list' && nested.items[0]).toEqual([
      { type: 'paragraph', children: [text('a')] },
    ])
  })

  it('only treats the end of the stream as cut off, not earlier blocks', () => {
    expect(parseMarkdown('a **b\n\nc **d', true)).toEqual([
      { type: 'paragraph', children: [text('a **b')] },
      { type: 'paragraph', children: [text('c '), { type: 'strong', children: [text('d')] }] },
    ])
    expect(parseMarkdown('- a **b\n- c', true)).toMatchObject([
      { items: [[{ children: [text('a **b')] }], [{ children: [text('c')] }]] },
    ])
  })

  it('reads every prefix of a document without throwing', () => {
    const doc =
      '# Plan\n\nSome **bold** and *it* with `code` and [a link](https://a.com).\n\n1. one\n   - nested [x](mailto:a@b.c)\n2. two\n\n> quote\n\n| a | b |\n|:-|-:|\n| 1 | 2 |\n\n```ts\nconst x = 1\n```\n\n---\n\nEnd.'
    for (let n = 0; n <= doc.length; n++) {
      expect(() => parseMarkdown(doc.slice(0, n), true)).not.toThrow()
    }
    expect(parseMarkdown(doc, true)).toEqual(parseMarkdown(doc, false))
  })

  it('normalizes Windows line endings', () => {
    expect(types(parseMarkdown('# a\r\n\r\nb'))).toEqual(['heading', 'paragraph'])
  })
})

describe('StreamingMarkdown', () => {
  it('renders elements, safe links in a new tab and code in a code block', () => {
    const { container } = render(
      <StreamingMarkdown>
        {
          '## Hi\n\n**Bold** [docs](https://a.com) [bad](javascript:alert(1))\n\n```js\nlet a\n```\n\n- x\n\n| h |\n|---|\n| c |'
        }
      </StreamingMarkdown>,
    )
    expect(screen.getByRole('heading', { level: 2, name: 'Hi' })).toBeTruthy()
    const link = screen.getByRole('link', { name: 'docs' })
    expect(link.getAttribute('href')).toBe('https://a.com/')
    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.getAttribute('rel')).toBe('noopener noreferrer')
    expect(screen.queryByRole('link', { name: 'bad' })).toBeNull()
    expect(screen.getByText('bad').closest('a')?.hasAttribute('href')).toBe(false)
    expect(container.querySelector('[data-slot=code-block]')?.textContent).toContain('let a')
    expect(screen.getByRole('listitem').textContent).toBe('x')
    expect(screen.getByRole('columnheader', { name: 'h' })).toBeTruthy()
    expect(container.innerHTML).not.toContain('javascript')
  })

  it('renders HTML in the text as text', () => {
    const { container } = render(
      <StreamingMarkdown>{'<img src=x onerror=alert(1)> <b>hi</b>'}</StreamingMarkdown>,
    )
    expect(container.querySelector('img, b')).toBeNull()
    expect(container.textContent).toContain('<b>hi</b>')
  })

  it('wraps words while streaming and keeps the ones already shown', () => {
    const { container, rerender } = render(
      <StreamingMarkdown streaming>{'Hello wor'}</StreamingMarkdown>,
    )
    const root = container.firstElementChild as HTMLElement
    expect(root.getAttribute('aria-busy')).toBe('true')
    const first = root.querySelector('p span')
    expect(first?.textContent).toBe('Hello')
    rerender(<StreamingMarkdown streaming>{'Hello world, and **mo'}</StreamingMarkdown>)
    expect(root.querySelector('p span')).toBe(first)
    expect(root.querySelector('strong')?.textContent).toBe('mo')
    rerender(<StreamingMarkdown>{'Hello world, and **more**'}</StreamingMarkdown>)
    expect(root.hasAttribute('aria-busy')).toBe(false)
    expect(root.querySelector('p span')).toBeNull()
    expect(root.textContent).toBe('Hello world, and more')
  })

  it('keeps a link’s element when its address arrives', () => {
    const { container, rerender } = render(
      <StreamingMarkdown streaming>{'[docs](https://a.c'}</StreamingMarkdown>,
    )
    const a = container.querySelector('a')
    expect(a?.hasAttribute('href')).toBe(false)
    rerender(<StreamingMarkdown streaming>{'[docs](https://a.com)'}</StreamingMarkdown>)
    expect(container.querySelector('a')).toBe(a)
    expect(a?.getAttribute('href')).toBe('https://a.com/')
  })
})
