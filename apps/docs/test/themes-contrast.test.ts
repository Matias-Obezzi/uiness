import { describe, expect, it } from 'vitest'
import { checkContrast, closestCharts, MIN_CHART_DELTA } from '../src/lib/contrast'
import { directions } from '../src/lib/directions'
import { presets, themeVars } from '../src/lib/themes'

// Every theme a reader can pick, in both modes, has to be readable: text pairs at 4.5:1 and the
// focus ring at 3:1 on the background (WCAG 1.4.3 and 1.4.11). Borders are left out on
// purpose: in this design language they separate surfaces and carry no meaning of their own.
const themes = [...presets, ...directions].flatMap((p) =>
  (['light', 'dark'] as const).map((mode) => ({
    name: `${p.name} ${mode}`,
    vars: themeVars(p.theme)[mode],
  })),
)

describe.each(themes)('$name', ({ vars }) => {
  it('meets contrast minimums', () => {
    const fails = checkContrast(vars)
      .filter((r) => !r.pass)
      .map((r) => `${r.label}: ${r.ratio.toFixed(2)} < ${r.min}`)
    expect(fails).toEqual([])
  })

  it(`keeps chart colors at least ${MIN_CHART_DELTA} ΔEOK apart`, () => {
    const { a, b, delta } = closestCharts(vars)
    expect(delta, `chart-${a} and chart-${b}`).toBeGreaterThanOrEqual(MIN_CHART_DELTA)
  })
})
