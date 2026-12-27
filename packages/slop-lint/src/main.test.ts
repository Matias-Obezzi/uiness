import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { main } from './main'

let dir: string
beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'slop-lint-'))
  mkdirSync(join(dir, 'src'))
  mkdirSync(join(dir, 'node_modules'))
  writeFileSync(
    join(dir, 'src', 'clean.tsx'),
    `<p className="text-muted-foreground">Exports in 3 formats</p>\n`,
  )
  writeFileSync(join(dir, 'src', 'warn.tsx'), `<p className="text-gray-500">x</p>\n`)
  writeFileSync(
    join(dir, 'src', 'error.tsx'),
    `<h1 className="bg-clip-text text-transparent">x</h1>\n`,
  )
  writeFileSync(
    join(dir, 'src', 'error.test.tsx'),
    `<h1 className="bg-clip-text text-transparent">x</h1>\n`,
  )
  writeFileSync(
    join(dir, 'node_modules', 'dep.tsx'),
    `<h1 className="bg-clip-text text-transparent">x</h1>\n`,
  )
})
afterAll(() => rmSync(dir, { recursive: true, force: true }))

async function run(...argv: string[]) {
  let out = ''
  let err = ''
  const code = await main(argv, {
    stdout: { write: (s: string) => (out += s) },
    stderr: { write: (s: string) => (err += s) },
    cwd: dir,
  })
  return { code, out, err }
}

describe('cli', () => {
  it('exits 0 when clean', async () => {
    expect(await run('src/clean.tsx')).toMatchObject({ code: 0, out: 'No slop found.\n' })
  })

  it('exits 0 on warnings, 1 past --max-warnings', async () => {
    expect((await run('src/warn.tsx')).code).toBe(0)
    expect((await run('src/warn.tsx', '--max-warnings', '0')).code).toBe(1)
    expect((await run('src/warn.tsx', '--max-warnings', '1')).code).toBe(0)
  })

  it('exits 1 on errors, and lints folders without node_modules and tests', async () => {
    const { code, out } = await run('--format', 'json')
    expect(code).toBe(1)
    expect(JSON.parse(out).map((f: { file: string }) => f.file)).toEqual([
      'src/error.tsx',
      'src/warn.tsx',
    ])
  })

  it('takes globs, rule filters and ignores', async () => {
    expect(JSON.parse((await run('src/*rror*.tsx', '--format', 'json')).out)).toHaveLength(1)
    expect((await run('--rule', 'raw-color')).code).toBe(0)
    expect((await run('--ignore-rule', 'gradient-text')).code).toBe(0)
    expect((await run('--ignore', 'error.tsx')).code).toBe(0)
  })

  it('exits 2 on bad usage', async () => {
    expect((await run('--rule', 'nope')).code).toBe(2)
    expect((await run('--format', 'xml')).code).toBe(2)
    expect((await run('--bogus')).code).toBe(2)
    expect((await run('missing.tsx')).code).toBe(2)
  })

  it('exits 2 with install steps when playwright-core is missing', async () => {
    const { code, err } = await run('--render', 'http://localhost:1')
    expect(code).toBe(2)
    expect(err).toContain('npm i -D playwright-core')
  })

  it('lists the rules', async () => {
    const { code, out } = await run('--list-rules')
    expect(code).toBe(0)
    expect(out).toContain('gradient-text')
    expect(out).toContain('small-target')
  })
})
