import { lintText } from './lint'
import { rules } from './rules'

const ids = (text: string, file = 'page.tsx') => lintText(text, file).map((f) => f.ruleId)
const only = (rule: string, text: string, file = 'page.tsx') =>
  lintText(text, file, { rules: [rule] })

describe('rules', () => {
  it('every rule has an id, a severity, a message and a docs anchor', () => {
    for (const r of rules) {
      expect(r.id).toMatch(/^[a-z]+(-[a-z]+)*$/)
      expect(['error', 'warn']).toContain(r.severity)
      expect(r.message.length).toBeGreaterThan(20)
      expect(r.url).toBe(`https://uiness.vercel.app/docs/slop-lint#${r.id}`)
    }
    expect(new Set(rules.map((r) => r.id)).size).toBe(rules.length)
  })

  it('gradient-text', () => {
    const [hit] = only(
      'gradient-text',
      `<h1 className="bg-linear-to-r from-primary to-chart-2 bg-clip-text text-transparent">Hi</h1>`,
    )
    expect(hit).toMatchObject({ line: 1, column: 55, severity: 'error' })
    expect(
      only(
        'gradient-text',
        `<h1 className={cn('bg-clip-text', active && 'text-transparent')}>Hi</h1>`,
      ),
    ).toHaveLength(1)
    expect(
      only(
        'gradient-text',
        `.title { background-clip: text; -webkit-text-fill-color: transparent; }`,
        'a.css',
      ),
    ).toHaveLength(1)
    expect(
      only('gradient-text', `<h1 className="bg-clip-text text-foreground">Hi</h1>`),
    ).toHaveLength(0)
    expect(only('gradient-text', `<h1 className="text-transparent">Hi</h1>`)).toHaveLength(0)
  })

  it('default-ai-palette', () => {
    expect(
      only(
        'default-ai-palette',
        `<div className="bg-gradient-to-r from-purple-500 to-pink-500" />`,
      ),
    ).toHaveLength(1)
    expect(
      only(
        'default-ai-palette',
        `<div className="bg-linear-to-br from-indigo-600 via-violet-500 to-cyan-400" />`,
      ),
    ).toHaveLength(1)
    expect(
      only(
        'default-ai-palette',
        `.hero { background: linear-gradient(90deg, #8b5cf6, #ec4899); }`,
        'a.css',
      ),
    ).toHaveLength(1)
    // A warm stop makes another gradient.
    expect(
      only(
        'default-ai-palette',
        `<div className="bg-linear-to-tr from-amber-400 via-rose-500 to-fuchsia-600" />`,
      ),
    ).toHaveLength(0)
    expect(
      only('default-ai-palette', `<div className="bg-linear-to-r from-primary to-chart-2" />`),
    ).toHaveLength(0)
  })

  it('raw-color names the token to use', () => {
    const found = only(
      'raw-color',
      `<p className="bg-white text-gray-500 border-zinc-200 dark:bg-black text-[#ff0000]">x</p>`,
    )
    expect(found.map((f) => f.message.match(/`([^`]+)`/)?.[1])).toEqual([
      'bg-white',
      'text-gray-500',
      'border-zinc-200',
      'bg-black',
      'text-[#ff0000]',
    ])
    expect(found[1]?.message).toContain('text-muted-foreground')
    expect(found[0]?.severity).toBe('warn')
  })

  it('raw-color leaves scrims, translucent overlays, print styles and tokens alone', () => {
    expect(
      only(
        'raw-color',
        `<div className="fixed inset-0 bg-black" /><div className="bg-black/50 text-white/90 print:text-black bg-background text-foreground" /><div className="bg-linear-to-br from-(--brand) to-(--brand-2) text-white" />`,
      ),
    ).toHaveLength(0)
    expect(only('raw-color', `.a { color: #fff }`, 'a.css')).toHaveLength(0)
  })

  it('glow', () => {
    expect(
      only(
        'glow',
        `<div className="absolute -top-10 size-64 rounded-full bg-primary/20 blur-3xl" />`,
      ),
    ).toHaveLength(1)
    expect(only('glow', `<div className="shadow-[0_0_40px_var(--primary)]" />`)).toHaveLength(1)
    expect(only('glow', `.card { box-shadow: 0 0 24px #a855f7; }`, 'a.css')).toHaveLength(1)
    // A ring, a dark shadow, a blur with no color or position.
    expect(
      only(
        'glow',
        `<div className="shadow-[0_0_0_1px_var(--border)] shadow-[0_0_12px_rgb(0_0_0/0.1)]" /><div className="blur-3xl" /><div className="absolute blur-2xl" />`,
      ),
    ).toHaveLength(0)
    expect(only('glow', `.ring { box-shadow: 0 0 0 3px var(--ring); }`, 'a.css')).toHaveLength(0)
  })

  it('eyebrow', () => {
    const page = `
      <p className="text-xs uppercase tracking-widest text-primary">New feature</p>
      <h2>Ship faster</h2>`
    expect(only('eyebrow', page)).toMatchObject([{ line: 2 }])
    expect(only('eyebrow', `<Hero eyebrow="Introducing" />`)).toHaveLength(1)
    // Not before a heading, too long, or carrying information.
    expect(
      only('eyebrow', `<p className="uppercase tracking-wide">Label</p><p>Body</p>`),
    ).toHaveLength(0)
    expect(
      only(
        'eyebrow',
        `<p className="uppercase tracking-wide">This is a long sentence that is not an eyebrow at all ok</p><h2>T</h2>`,
      ),
    ).toHaveLength(0)
    expect(
      only('eyebrow', `<p className="uppercase tracking-wide">{version}</p>\n<h2>T</h2>`),
    ).toHaveLength(0)
  })

  it('icon-card-row', () => {
    const mapped = `
      <div className="grid gap-6 md:grid-cols-3">
        {features.map((f) => (
          <div key={f.title} className="rounded-xl border bg-card p-6">
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10">
              <f.icon className="size-5" />
            </div>
            <h3>{f.title}</h3>
          </div>
        ))}
      </div>`
    expect(only('icon-card-row', mapped)).toMatchObject([{ line: 2, severity: 'warn' }])
    const tile = `<div className="flex size-12 items-center justify-center rounded-full bg-muted"><ZapIcon /></div>`
    expect(
      only('icon-card-row', `<div className="grid grid-cols-3">${tile}${tile}${tile}</div>`),
    ).toHaveLength(1)
    // Two tiles, a grid of 2, small check marks, or tiles after the grid closes.
    expect(
      only('icon-card-row', `<div className="grid grid-cols-3">${tile}${tile}</div>`),
    ).toHaveLength(0)
    expect(
      only('icon-card-row', `<div className="grid grid-cols-2">${tile}${tile}${tile}</div>`),
    ).toHaveLength(0)
    const check = `<span className="flex size-4 items-center justify-center rounded-full bg-primary"><CheckIcon /></span>`
    expect(
      only(
        'icon-card-row',
        `<ul className="grid grid-cols-3">{plans.map((p) => <li>${check}</li>)}</ul>`,
      ),
    ).toHaveLength(0)
    expect(
      only(
        'icon-card-row',
        `<div className="grid grid-cols-3"><p>a</p></div><div>${tile}${tile}${tile}</div>`,
      ),
    ).toHaveLength(0)
  })

  it('motion-everywhere', () => {
    expect(
      only(
        'motion-everywhere',
        `<section className="animate-in fade-in slide-in-from-bottom-4">x</section>`,
      ),
    ).toHaveLength(1)
    expect(only('motion-everywhere', `<motion.div whileInView={{ opacity: 1 }} />`)).toHaveLength(1)
    expect(
      only(
        'motion-everywhere',
        `<a className="transition hover:scale-105">x</a><div className="hover:-translate-y-1" />`,
      ),
    ).toHaveLength(2)
    // State changes: a popover opening, a panel shown on a condition.
    expect(
      only(
        'motion-everywhere',
        `<div className="data-[state=open]:animate-in data-[state=open]:fade-in-0" />{open && (<section className="animate-in fade-in">x</section>)}<div className="animate-in fade-in" />`,
      ),
    ).toHaveLength(0)
    expect(
      only('motion-everywhere', `<a className="hover:scale-100 group-hover:scale-105">x</a>`),
    ).toHaveLength(0)
  })

  it('filler-copy, in text and strings only', () => {
    const found = only(
      'filler-copy',
      `<p>Seamless sync that will supercharge your team.</p>\nconst copy = 'Unlock the power of AI'`,
    )
    expect(found.map((f) => f.line)).toEqual([1, 1, 2])
    expect(found[0]?.message).toContain('“Seamless”')
    expect(only('filler-copy', `<p>Lorem ipsum dolor</p>`)).toHaveLength(1)
    // Identifiers, comments, single words and honest uses.
    expect(
      only(
        'filler-copy',
        `const seamless = true // seamless\nconst v = 'elevated'\n<p>Unlock this device with your fingerprint.</p>\n<p>Rewards unlocked</p>`,
      ),
    ).toHaveLength(0)
  })

  it('fake-proof', () => {
    expect(only('fake-proof', `<p>Trusted by 12,000+ teams</p>`)).toHaveLength(1)
    expect(only('fake-proof', `const stat = 'Join 10k+ developers today'`)).toHaveLength(1)
    expect(
      only('fake-proof', `<div>{[1, 2, 3, 4, 5].map((i) => <StarIcon key={i} />)}</div>`),
    ).toHaveLength(1)
    expect(only('fake-proof', `<p>★★★★★</p>`)).toHaveLength(1)
    expect(only('fake-proof', `<p>We have 12 teams</p><Rating value={4} />`)).toHaveLength(0)
    expect(
      only('fake-proof', `<p>Trusted by 12,000+ teams</p><cite>Source: our 2026 survey</cite>`),
    ).toHaveLength(0)
  })

  it('emoji-icons', () => {
    expect(only('emoji-icons', `const features = [{ icon: '🚀', title: 'Fast' }]`)).toHaveLength(1)
    expect(only('emoji-icons', `<h3>⚡ Lightning fast</h3>`)).toHaveLength(1)
    expect(only('emoji-icons', `<span>✨</span>\n<h3>Magic</h3>`)).toHaveLength(1)
    expect(only('emoji-icons', `## 🎉 Release`, 'a.mdx')).toHaveLength(1)
    // Reactions, stars and check marks are content.
    expect(
      only('emoji-icons', `const reactions = ['👍', '❤️']\n<h3>★ Rated</h3><h3>✓ Done</h3>`),
    ).toHaveLength(0)
  })
})

describe('smooth-gradient', () => {
  const hero = `<div className="absolute inset-0 bg-linear-to-br from-primary to-chart-2" />`

  it('flags a full-bleed gradient with no texture in the file', () => {
    expect(only('smooth-gradient', hero)).toMatchObject([{ line: 1, column: 34, severity: 'warn' }])
    expect(
      only(
        'smooth-gradient',
        `<main className="min-h-screen bg-gradient-to-b from-muted to-background" />`,
      ),
    ).toHaveLength(1)
    expect(
      only(
        'smooth-gradient',
        `<div className="h-full w-full" style={{ background: 'radial-gradient(circle, red, blue)' }} />`,
      ),
    ).toHaveLength(1)
    expect(
      only('smooth-gradient', `body { background: linear-gradient(#fff, #eee); }`, 'a.css'),
    ).toHaveLength(1)
  })

  it('leaves textured files, small gradients, text, scrims and images alone', () => {
    expect(
      only('smooth-gradient', `import { NoiseTexture } from './noise-texture'\n${hero}`),
    ).toHaveLength(0)
    expect(
      only(
        'smooth-gradient',
        `<button className="rounded-md bg-linear-to-r from-primary to-chart-2 px-4">Go</button>`,
      ),
    ).toHaveLength(0)
    expect(
      only(
        'smooth-gradient',
        `<h1 className="size-full bg-linear-to-r from-primary to-chart-2 bg-clip-text">Hi</h1>`,
      ),
    ).toHaveLength(0)
    expect(
      only(
        'smooth-gradient',
        `<div className="absolute inset-0 bg-linear-to-t from-background to-transparent" />`,
      ),
    ).toHaveLength(0)
    expect(
      only(
        'smooth-gradient',
        `<div className="absolute inset-0 bg-linear-to-t from-black/80 to-black/10" /><span className="size-full bg-linear-to-b from-primary to-chart-2" /><div className="absolute inset-0 bg-[radial-gradient(var(--primary),transparent)]" /><div className="size-full" style={{ mask: 'linear-gradient(#000, #000)' }} />`,
      ),
    ).toHaveLength(0)
    expect(
      only(
        'smooth-gradient',
        `<div className="absolute inset-x-0 top-0 h-40 bg-linear-to-b from-muted" />`,
      ),
    ).toHaveLength(0)
    expect(
      only(
        'smooth-gradient',
        `.card { background: linear-gradient(#fff, #eee); }\nbody { background: url(a.png), linear-gradient(#fff, #eee); }`,
        'a.css',
      ),
    ).toHaveLength(0)
  })

  it('turns off with a comment', () => {
    expect(
      only('smooth-gradient', `{/* slop-lint-disable-next-line smooth-gradient */}\n${hero}`),
    ).toHaveLength(0)
  })
})

describe('suppression comments', () => {
  const bad = `<h1 className="bg-clip-text text-transparent bg-white">Hi</h1>`

  it('turns rules off for the next line', () => {
    expect(ids(`// slop-lint-disable-next-line gradient-text\n${bad}`)).toEqual(['raw-color'])
    expect(ids(`{/* slop-lint-disable-next-line gradient-text, raw-color */}\n${bad}`)).toEqual([])
    expect(ids(`{/* slop-lint-disable-next-line */}\n${bad}`)).toEqual([])
    expect(ids(`// slop-lint-disable-next-line gradient-text\n\n${bad}`)).toContain('gradient-text')
  })

  it('turns rules off for the file, in any comment syntax', () => {
    expect(ids(`${bad}\n/* slop-lint-disable raw-color -- the logo is white */`)).toEqual([
      'gradient-text',
    ])
    expect(
      ids(
        `<!-- slop-lint-disable gradient-text -->\n${bad.replace('className', 'class')}`,
        'a.html',
      ),
    ).toEqual(['raw-color'])
    expect(ids(`/* slop-lint-disable */\n${bad}`)).toEqual([])
  })
})
