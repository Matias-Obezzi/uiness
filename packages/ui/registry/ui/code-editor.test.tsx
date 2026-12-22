import { fireEvent, render, screen } from '@testing-library/react'
import * as React from 'react'
import { describe, expect, it } from 'vitest'
import {
  autoClose,
  CodeEditor,
  deletePair,
  type EditorState,
  indent,
  newline,
  outdent,
  toggleComment,
  tokenize,
} from './code-editor'

/** `|` marks the caret, `[` and `]` a selection. */
function state(text: string): EditorState {
  const caret = text.indexOf('|')
  if (caret !== -1) return { value: text.replace('|', ''), start: caret, end: caret }
  const start = text.indexOf('[')
  const end = text.indexOf(']') - 1
  return { value: text.replace('[', '').replace(']', ''), start, end }
}

function show({ value, start, end }: EditorState) {
  if (start === end) return `${value.slice(0, start)}|${value.slice(start)}`
  return `${value.slice(0, start)}[${value.slice(start, end)}]${value.slice(end)}`
}

describe('editing commands', () => {
  it('indents a caret by typing two spaces, and a selection across lines line by line', () => {
    expect(show(indent(state('a|b')))).toBe('a  |b')
    expect(show(indent(state('[one\ntwo]\nthree')))).toBe('[  one\n  two]\nthree')
    // A selection that ends at the start of a line leaves that line alone.
    expect(show(indent(state('x\n[one\n]two')))).toBe('x\n[  one\n]two')
  })

  it('outdents every touched line by up to one indent', () => {
    expect(show(outdent(state('    a|b')))).toBe('  a|b')
    expect(show(outdent(state('[  one\n two\nthree]')))).toBe('[one\ntwo\nthree]')
    expect(show(outdent(state('\t|x')))).toBe('|x')
  })

  it('toggles line comments at the shallowest indent, and back', () => {
    const commented = toggleComment(state('[  a\n    b]'), 'ts')
    expect(commented && show(commented)).toBe('[  // a\n  //   b]')
    const back = commented && toggleComment(commented, 'ts')
    expect(back && show(back)).toBe('[  a\n    b]')
    // Mixed lines comment all of them; blank lines stay blank.
    expect(toggleComment(state('[// a\n\nb]'), 'js')?.value).toBe('// // a\n\n// b')
  })

  it('wraps each line for CSS and HTML, and has nothing for JSON', () => {
    const css = toggleComment(state('color: red;|'), 'css')
    expect(css?.value).toBe('/* color: red; */')
    expect(css && toggleComment(css, 'css')?.value).toBe('color: red;')
    expect(toggleComment(state('<p>|</p>'), 'html')?.value).toBe('<!-- <p></p> -->')
    expect(toggleComment(state('{|}'), 'json')).toBeNull()
  })

  it('closes brackets and quotes, wraps a selection, and steps over a closer', () => {
    expect(show(autoClose(state('f|'), '(') as EditorState)).toBe('f(|)')
    expect(show(autoClose(state('x = [a]'), '"') as EditorState)).toBe('x = "[a]"')
    expect(show(autoClose(state('f(|)'), ')') as EditorState)).toBe('f()|')
    expect(show(autoClose(state("'a|'"), "'") as EditorState)).toBe("'a'|")
    // Quotes next to a word, and openers before one, type as usual.
    expect(autoClose(state('don|'), "'")).toBeNull()
    expect(autoClose(state('|word'), '(')).toBeNull()
    expect(autoClose(state('a|'), 'b')).toBeNull()
  })

  it('removes an empty pair with Backspace', () => {
    expect(show(deletePair(state('f(|)')) as EditorState)).toBe('f|')
    expect(deletePair(state('f(|x)'))).toBeNull()
  })

  it('keeps the indent on Enter and opens a block between brackets', () => {
    expect(show(newline(state('  a|b')))).toBe('  a\n  |b')
    expect(show(newline(state('  if (x) {|}')))).toBe('  if (x) {\n    |\n  }')
  })
})

describe('tokenize', () => {
  it('splits code into typed tokens that join back into the source', () => {
    const code = 'const n = 42 // count\nconst s = "hi"'
    const tokens = tokenize(code, 'ts')
    expect(tokens.map((t) => t.text).join('')).toBe(code)
    expect(tokens.filter((t) => t.type).map((t) => [t.type, t.text])).toEqual([
      ['keyword', 'const'],
      ['number', '42'],
      ['comment', '// count'],
      ['keyword', 'const'],
      ['string', '"hi"'],
    ])
  })

  it('reads JSON keys, CSS properties and HTML tags', () => {
    const types = (code: string, lang: Parameters<typeof tokenize>[1]) =>
      tokenize(code, lang)
        .filter((t) => t.type)
        .map((t) => `${t.type}:${t.text}`)
    expect(types('{"a": true}', 'json')).toEqual(['property:"a"', 'keyword:true'])
    expect(types('a:hover { color: red }', 'css')).toEqual(['property:color'])
    expect(types('<a href="/">x</a>', 'html')).toEqual([
      'keyword:<a',
      'property:href',
      'string:"/"',
      'keyword:>',
      'keyword:</a',
      'keyword:>',
    ])
  })
})

function Controlled({ initial = '' }: { initial?: string }) {
  const [value, setValue] = React.useState(initial)
  return <CodeEditor value={value} onChange={setValue} language="ts" />
}

describe('CodeEditor', () => {
  it('is a named, multiline textbox described with the way out', () => {
    render(<Controlled />)
    const box = screen.getByRole('textbox', { name: 'Code editor' })
    expect(box.getAttribute('aria-describedby')).toBeTruthy()
    expect(
      document.getElementById(box.getAttribute('aria-describedby') as string)?.textContent,
    ).toMatch(/Escape, then Tab/)
  })

  it('runs the commands from the keyboard and keeps the value controlled', () => {
    render(<Controlled initial="a" />)
    const box = screen.getByRole('textbox') as HTMLTextAreaElement
    box.setSelectionRange(1, 1)
    fireEvent.keyDown(box, { key: '(' })
    expect(box.value).toBe('a()')
    expect(box.selectionStart).toBe(2)
    fireEvent.keyDown(box, { key: '/', ctrlKey: true })
    expect(box.value).toBe('// a()')
    fireEvent.keyDown(box, { key: 'Tab', shiftKey: false })
    expect(box.value).toContain('  ')
  })

  it('lets Tab leave after Escape', () => {
    render(<Controlled initial="x" />)
    const box = screen.getByRole('textbox') as HTMLTextAreaElement
    fireEvent.keyDown(box, { key: 'Escape' })
    expect(fireEvent.keyDown(box, { key: 'Tab' })).toBe(true)
    expect(box.value).toBe('x')
  })

  it('colors the code in a hidden copy under the textarea', () => {
    const { container } = render(<Controlled initial={'const a = 1\nlet b'} />)
    const pre = container.querySelector('pre')
    expect(pre?.getAttribute('aria-hidden')).toBe('true')
    expect(pre?.querySelectorAll('.block')).toHaveLength(2)
    expect(container.querySelector('[data-slot=code-editor-gutter]')?.textContent).toBe('12')
  })
})
