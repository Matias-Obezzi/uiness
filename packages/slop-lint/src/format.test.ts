import { formatGithub, formatJson, formatSarif, formatText } from './format'
import { type Finding, lintText } from './lint'

const fixture = `export function Hero() {
  return (
    <section>
      <h1 className="bg-clip-text text-transparent">Seamless, effortless</h1>
      <p className="text-gray-500">Trusted by 10,000+ teams</p>
    </section>
  )
}
`
const findings = lintText(fixture, 'src/hero.tsx')
const rendered: Finding = {
  ruleId: 'overflow',
  severity: 'error',
  message: 'The page is 420px wide in a 360px screen.',
  file: 'http://localhost:3000/',
  width: 360,
}

describe('formatters', () => {
  it('text groups by file and ends with a summary', () => {
    const text = formatText([...findings, rendered])
    expect(text).toContain('src/hero.tsx\n')
    expect(text).toContain('http://localhost:3000/ at 360px\n')
    expect(text).toMatch(/4:22 {2}error {2}Gradient text/)
    expect(text.trim().split('\n').at(-1)).toBe('6 problems (2 errors, 4 warnings)')
    expect(text).not.toContain('\x1b[')
    expect(formatText(findings, true)).toContain('\x1b[31m')
    expect(formatText([])).toBe('No slop found.\n')
  })

  it('json is the findings', () => {
    expect(JSON.parse(formatJson(findings))).toEqual(findings)
  })

  it('github annotations', () => {
    expect(formatGithub([...findings, rendered])).toMatchSnapshot()
  })

  it('sarif 2.1.0', () => {
    const sarif = JSON.parse(formatSarif([...findings, rendered]))
    expect(sarif.version).toBe('2.1.0')
    const run = sarif.runs[0]
    for (const result of run.results) {
      expect(run.tool.driver.rules[result.ruleIndex].id).toBe(result.ruleId)
    }
    expect(formatSarif([...findings, rendered])).toMatchSnapshot()
  })
})
