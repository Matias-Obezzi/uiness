import { analyzeRender, type Box, type RenderElement, type RenderSnapshot } from './render'

let next = 0
const box = (x: number, y: number, width: number, height: number): Box => ({ x, y, width, height })
const el = (b: Box, extra: Partial<RenderElement> = {}): RenderElement => ({
  id: next++,
  selector: `#e${next}`,
  box: b,
  boxes: [b],
  text: true,
  control: false,
  inline: false,
  within: [],
  clipped: false,
  hitPad: [0, 0, 0, 0],
  ...extra,
})
const snap = (elements: RenderElement[], extra: Partial<RenderSnapshot> = {}): RenderSnapshot => ({
  url: 'http://localhost/',
  width: 360,
  touch: true,
  scrollWidth: 360,
  elements,
  ...extra,
})
const ids = (s: RenderSnapshot) => analyzeRender(s).map((f) => f.ruleId)

describe('analyzeRender', () => {
  it('names the element that widens the page, the deepest of the widest', () => {
    const wrapper = el(box(0, 0, 600, 40), { text: false, selector: 'div.row' })
    const inner = el(box(0, 0, 600, 40), { selector: 'div.row > pre', within: [wrapper.id] })
    const scroller = el(box(0, 100, 900, 40), { clipped: true, selector: 'div.carousel > img' })
    const [finding] = analyzeRender(snap([wrapper, inner, scroller], { scrollWidth: 600 }))
    expect(finding).toMatchObject({
      ruleId: 'overflow',
      severity: 'error',
      selector: 'div.row > pre',
      width: 360,
    })
    expect(finding?.message).toContain('600px wide in a 360px screen')
    expect(ids(snap([scroller]))).toEqual([])
  })

  it('reports text and controls painted on top of each other, once per pair', () => {
    const a = el(box(10, 10, 100, 20))
    const b = el(box(20, 12, 100, 20))
    const child = el(box(20, 12, 50, 20), { within: [b.id] })
    expect(analyzeRender(snap([a, b, child]))).toMatchObject([
      { ruleId: 'overlap', selector: a.selector },
    ])
  })

  it('leaves nested elements, labels, line boxes that do not touch and grazes alone', () => {
    const button = el(box(0, 0, 100, 44), { control: true })
    const label = el(box(10, 10, 50, 20), { within: [button.id] })
    const input = el(box(0, 100, 200, 44), { control: true })
    const floating = el(box(8, 110, 60, 16), { labelFor: input.id })
    // A wrapped line: the union of its lines would cover the word beside it, its boxes do not.
    const wrapped = el(box(0, 200, 300, 40), {
      boxes: [box(200, 200, 100, 20), box(0, 220, 80, 20)],
    })
    const beside = el(box(100, 220, 60, 20))
    const graze = el(box(0, 300, 100, 20))
    const neighbour = el(box(98, 300, 100, 20))
    expect(ids(snap([button, label, input, floating, wrapped, beside, graze, neighbour]))).toEqual(
      [],
    )
  })

  it('checks 44px targets on touch widths, counting an invisible ::after', () => {
    const small = el(box(0, 0, 24, 24), { control: true, selector: 'button.close' })
    const padded = el(box(0, 100, 24, 36), { control: true, hitPad: [10, 10, 4, 4] })
    const link = el(box(0, 200, 40, 18), { control: true, inline: true })
    const nested = el(box(0, 300, 20, 20), { control: true, within: [padded.id] })
    const found = analyzeRender(snap([small, padded, link, nested]))
    expect(found).toMatchObject([
      { ruleId: 'small-target', severity: 'warn', selector: 'button.close' },
    ])
    expect(found[0]?.message).toContain('24×24px')
    expect(ids(snap([small], { touch: false, width: 1280 }))).toEqual([])
  })
})
