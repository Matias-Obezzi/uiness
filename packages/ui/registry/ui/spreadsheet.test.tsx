import { createEvent, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { LabelsProvider } from '@/lib/labels'
import {
  columnName,
  evaluateSheet,
  formatValue,
  parseRef,
  parseTSV,
  Spreadsheet,
  toTSV,
} from './spreadsheet'

describe('columnName and parseRef', () => {
  it('names columns past Z', () => {
    expect([0, 25, 26, 51, 701, 702].map(columnName)).toEqual(['A', 'Z', 'AA', 'AZ', 'ZZ', 'AAA'])
  })

  it('reads a reference as row and column', () => {
    expect(parseRef('A1')).toEqual([0, 0])
    expect(parseRef('b3')).toEqual([2, 1])
    expect(parseRef('AA10')).toEqual([9, 26])
    expect(parseRef('A0')).toBeNull()
    expect(parseRef('SUM')).toBeNull()
  })
})

describe('evaluateSheet', () => {
  const one = (formula: string, data: string[][] = []) =>
    formatValue(evaluateSheet([[formula], ...data.map((row) => ['', ...row])])[0]?.[0])

  it('does arithmetic with precedence, parentheses and signs', () => {
    expect(one('=1+2*3')).toBe('7')
    expect(one('=(1+2)*3')).toBe('9')
    expect(one('=10/4-1')).toBe('1.5')
    expect(one('=-2*-3')).toBe('6')
    expect(one('=0.1+0.2')).toBe('0.3')
    expect(one('= 2 * ( 3 + 4 ) ')).toBe('14')
  })

  it('reads other cells, as numbers, with blanks as zero', () => {
    const v = evaluateSheet([
      ['2', '3', '=A1*B1'],
      ['=C1+1', '', '=B2+A2'],
    ])
    expect(v[0]?.[2]).toBe(6)
    expect(v[1]?.[0]).toBe(7)
    expect(v[1]?.[2]).toBe(7)
  })

  it('sums, averages and finds the least and greatest over ranges', () => {
    const data = [['1'], ['2'], ['x'], ['6']]
    const at = (f: string) => formatValue(evaluateSheet([...data, [f]])[4]?.[0])
    expect(at('=SUM(A1:A4)')).toBe('9')
    expect(at('=avg(A1:A4)')).toBe('3')
    expect(at('=AVERAGE(A4:A1)')).toBe('3')
    expect(at('=MIN(A1:A4)')).toBe('1')
    expect(at('=MAX(A1:A4, 10, A1*20)')).toBe('20')
    expect(at('=SUM(A1, A2, 3)')).toBe('6')
    expect(at('=SUM(A1:A2)*2')).toBe('6')
  })

  it('gives error codes instead of throwing', () => {
    expect(one('=1/0')).toBe('#DIV/0!')
    expect(one('=B2+1', [['hello']])).toBe('#VALUE!')
    expect(one('=NOPE(1)')).toBe('#NAME?')
    expect(one('=1+')).toBe('#ERROR!')
    expect(one('=(1')).toBe('#ERROR!')
    expect(one('=1 2')).toBe('#ERROR!')
    expect(one('=AVG(B5:B6)')).toBe('#DIV/0!')
  })

  it('stops circular references with #CYCLE! and passes errors on', () => {
    expect(one('=A1+1')).toBe('#CYCLE!')
    const v = evaluateSheet([['=B1', '=A1', '=A1*2', '=SUM(A1:B1)', '5']])
    expect(v[0]?.slice(0, 4).map(formatValue)).toEqual(['#CYCLE!', '#CYCLE!', '#CYCLE!', '#CYCLE!'])
    expect(v[0]?.[4]).toBe(5)
  })

  it('keeps text as typed and reads numbers', () => {
    expect(evaluateSheet([[' 42 ', '1e3', 'abc', '']])[0]).toEqual([42, 1000, 'abc', ''])
  })
})

describe('TSV', () => {
  it('round-trips tabs, newlines and quotes', () => {
    const rows = [
      ['a', 'b\tc', 'say "hi"'],
      ['line\nbreak', '', '3'],
    ]
    expect(parseTSV(toTSV(rows))).toEqual(rows)
  })

  it('reads what Excel writes: CRLF and a trailing newline', () => {
    expect(parseTSV('1\t2\r\n3\t4\r\n')).toEqual([
      ['1', '2'],
      ['3', '4'],
    ])
    expect(parseTSV('one')).toEqual([['one']])
  })
})

describe('Spreadsheet', () => {
  const cell = (name: string) => {
    const ref = parseRef(name) as [number, number]
    return document.querySelector(`[data-row="${ref[0]}"][data-col="${ref[1]}"]`) as HTMLElement
  }

  it('is a grid with column and row headers', () => {
    render(<Spreadsheet rows={3} columns={2} />)
    const grid = screen.getByRole('grid', { name: 'Spreadsheet' })
    expect(grid.getAttribute('aria-multiselectable')).toBe('true')
    expect(
      within(grid)
        .getAllByRole('columnheader')
        .map((h) => h.textContent),
    ).toEqual(['A', 'B'])
    expect(
      within(grid)
        .getAllByRole('rowheader')
        .map((h) => h.textContent),
    ).toEqual(['1', '2', '3'])
    expect(within(grid).getAllByRole('gridcell')).toHaveLength(6)
  })

  it('edits by typing, commits with Enter and moves down', async () => {
    const onChange = vi.fn()
    render(<Spreadsheet rows={3} columns={2} onChange={onChange} />)
    await userEvent.click(cell('A1'))
    await userEvent.keyboard('5{Enter}')
    expect(onChange).toHaveBeenLastCalledWith([['5']])
    expect(document.activeElement).toBe(cell('A2'))
    await userEvent.keyboard('=A1*2{Tab}')
    expect(onChange).toHaveBeenLastCalledWith([['5'], ['=A1*2']])
    expect(cell('A2').textContent).toBe('10')
    expect(document.activeElement).toBe(cell('B2'))
  })

  it('shows the formula in the formula bar and edits from there', async () => {
    const onChange = vi.fn()
    render(<Spreadsheet defaultValue={[['2', '=A1+1']]} onChange={onChange} />)
    expect(cell('B1').textContent).toBe('3')
    await userEvent.click(cell('B1'))
    const bar = screen.getByRole('textbox', { name: 'Formula' })
    expect((bar as HTMLInputElement).value).toBe('=A1+1')
    expect(screen.getByRole('status', { name: 'Selected cells' }).textContent).toBe('B1')
    await userEvent.clear(bar)
    await userEvent.type(bar, '=A1*10{Enter}')
    expect(onChange).toHaveBeenLastCalledWith([['2', '=A1*10']])
    expect(cell('B1').textContent).toBe('20')
    expect(document.activeElement).toBe(cell('B1'))
  })

  it('cancels an edit with Escape', async () => {
    const onChange = vi.fn()
    render(<Spreadsheet defaultValue={[['keep']]} onChange={onChange} />)
    await userEvent.click(cell('A1'))
    await userEvent.keyboard('{Enter}{Backspace}{Backspace}x{Escape}')
    expect(onChange).not.toHaveBeenCalled()
    expect(cell('A1').textContent).toBe('keep')
  })

  it('selects a range with Shift and the arrows, copies it as TSV and clears it', async () => {
    const onChange = vi.fn()
    render(
      <Spreadsheet
        defaultValue={[
          ['1', '2'],
          ['3', '=A2+B1'],
        ]}
        onChange={onChange}
      />,
    )
    await userEvent.click(cell('A1'))
    await userEvent.keyboard('{Shift>}{ArrowRight}{ArrowDown}{/Shift}')
    expect(screen.getByRole('status', { name: 'Selected cells' }).textContent).toBe('A1:B2')
    expect(document.querySelectorAll('[aria-selected="true"]')).toHaveLength(4)

    const setData = vi.fn()
    const copy = createEvent.copy(cell('A1'))
    Object.defineProperty(copy, 'clipboardData', { value: { setData } })
    fireEvent(cell('A1'), copy)
    expect(setData).toHaveBeenCalledWith('text/plain', '1\t2\n3\t5')

    await userEvent.keyboard('{Delete}')
    expect(onChange).toHaveBeenLastCalledWith([
      ['', ''],
      ['', ''],
    ])
  })

  it('pastes TSV from the active cell and grows to fit', async () => {
    const onChange = vi.fn()
    render(<Spreadsheet rows={2} columns={2} onChange={onChange} />)
    await userEvent.click(cell('B2'))
    const paste = createEvent.paste(cell('B2'))
    Object.defineProperty(paste, 'clipboardData', {
      value: { getData: () => '1\t2\r\n3\t=B2+C3\r\n' },
    })
    fireEvent(cell('B2'), paste)
    expect(onChange).toHaveBeenLastCalledWith([[], ['', '1', '2'], ['', '3', '=B2+C3']])
    expect(screen.getAllByRole('columnheader')).toHaveLength(3)
    expect(cell('C3').textContent).toBe('#CYCLE!')
  })

  it('resizes a column with the arrow keys on its handle', async () => {
    render(<Spreadsheet rows={1} columns={2} />)
    const handle = screen.getByRole('separator', { name: 'Resize column A' })
    expect(handle.getAttribute('aria-valuenow')).toBe('96')
    handle.focus()
    await userEvent.keyboard('{ArrowRight}{Shift>}{ArrowLeft}{/Shift}')
    expect(handle.getAttribute('aria-valuenow')).toBe('72')
    // Only the selected column's handle is a tab stop.
    expect(screen.getByRole('separator', { name: 'Resize column B' }).tabIndex).toBe(-1)
  })

  it('takes labels from a provider', () => {
    render(
      <LabelsProvider labels={{ spreadsheet: { sheet: 'Hoja' } }}>
        <Spreadsheet rows={1} columns={1} />
      </LabelsProvider>,
    )
    expect(screen.getByRole('grid', { name: 'Hoja' })).toBeTruthy()
  })
})
