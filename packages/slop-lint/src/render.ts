import type { Finding } from './lint'
import { rules } from './rules'

export interface Box {
  x: number
  y: number
  width: number
  height: number
}

/** One element of the page as the browser laid it out: plain data, no DOM. */
export interface RenderElement {
  id: number
  selector: string
  /** The element's border box. */
  box: Box
  /** What it paints: one box per line of its own text, or its box for a control. */
  boxes: Box[]
  /** It holds text of its own. */
  text: boolean
  /** A link, button, field or anything with a role a finger presses. */
  control: boolean
  /** A link in the flow of text, exempt from the 44px rule. */
  inline: boolean
  /** Ids of the collected elements that contain it. */
  within: number[]
  /** For a label, the id of its control: the two may overlap. */
  labelFor?: number
  /** An ancestor clips or scrolls it sideways, so it cannot widen the page. */
  clipped: boolean
  /** How far an invisible ::before or ::after reaches past the box: left, right, top, bottom. */
  hitPad: [number, number, number, number]
}

export interface RenderSnapshot {
  url: string
  /** The viewport width. */
  width: number
  touch: boolean
  /** The document's scroll width. */
  scrollWidth: number
  elements: RenderElement[]
}

const severity = (id: string) => rules.find((r) => r.id === id)?.severity ?? 'error'
const round = (n: number) => Math.round(n)
const right = (b: Box) => b.x + b.width

/** The largest overlap between two sets of boxes, if it covers a quarter of the smaller box. */
function overlap(a: Box[], b: Box[]): { w: number; h: number } | undefined {
  for (const p of a) {
    for (const q of b) {
      const w = Math.min(right(p), right(q)) - Math.max(p.x, q.x)
      const h = Math.min(p.y + p.height, q.y + q.height) - Math.max(p.y, q.y)
      if (w > 2 && h > 2 && w * h >= 0.25 * Math.min(p.width * p.height, q.width * q.height))
        return { w, h }
    }
  }
  return undefined
}

/** The findings for one width. Pure, so it is tested on fixture data without a browser. */
export function analyzeRender(snap: RenderSnapshot): Finding[] {
  const out: Finding[] = []
  const add = (ruleId: string, message: string, selector?: string) =>
    out.push({
      ruleId,
      severity: severity(ruleId),
      message,
      file: snap.url,
      width: snap.width,
      selector,
    })
  const byId = new Map(snap.elements.map((e) => [e.id, e]))

  if (snap.scrollWidth > snap.width + 1) {
    const wide = snap.elements.filter((e) => !e.clipped && right(e.box) > snap.width + 1)
    const reach = Math.max(...wide.map((e) => right(e.box)))
    // Of the elements that reach furthest, the deepest is usually the cause.
    const worst = wide
      .filter((e) => right(e.box) >= reach - 1)
      .sort((a, b) => b.within.length - a.within.length)[0]
    add(
      'overflow',
      worst
        ? `The page is ${snap.scrollWidth}px wide in a ${snap.width}px screen: ${worst.selector} reaches ${round(reach)}px. Let it wrap or shrink (min-w-0, flex-wrap, max-w-full).`
        : `The page is ${snap.scrollWidth}px wide in a ${snap.width}px screen. Find what does not wrap.`,
      worst?.selector,
    )
  }

  const items = snap.elements.filter((e) => e.text || e.control)
  const reported: [number, number][] = []
  const family = (e: RenderElement) => [e.id, ...e.within]
  const related = (a: RenderElement, b: RenderElement) =>
    a.within.includes(b.id) || b.within.includes(a.id) || a.labelFor === b.id || b.labelFor === a.id
  for (let i = 0; i < items.length; i++) {
    const a = items[i] as RenderElement
    for (let j = i + 1; j < items.length; j++) {
      const b = items[j] as RenderElement
      if (related(a, b)) continue
      const hit = overlap(a.boxes, b.boxes)
      if (!hit) continue
      // One report per pair: skip it when an ancestor of either was reported already.
      const fa = family(a)
      const fb = family(b)
      if (
        reported.some(
          ([p, q]) => (fa.includes(p) && fb.includes(q)) || (fa.includes(q) && fb.includes(p)),
        )
      )
        continue
      reported.push([a.id, b.id])
      add(
        'overlap',
        `${a.selector} and ${b.selector} are painted on top of each other (${round(hit.w)}×${round(hit.h)}px). Stack them, let the row wrap, or reserve room.`,
        a.selector,
      )
    }
  }

  if (snap.touch) {
    for (const e of snap.elements) {
      if (!e.control || e.inline) continue
      const [l, r, t, b] = e.hitPad
      const w = e.box.width + l + r
      const h = e.box.height + t + b
      if (w >= 43.5 && h >= 43.5) continue
      // A control inside another control is pressed through its parent.
      if (e.within.some((id) => byId.get(id)?.control)) continue
      add(
        'small-target',
        `${e.selector} is ${round(w)}×${round(h)}px, under 44px for a finger. Grow its hit area (pointer-coarse:min-h-11, or an invisible ::after) without changing its look.`,
        e.selector,
      )
    }
  }
  return out
}

/**
 * Runs inside the page and only collects data. Kept free of imports and helpers, because the
 * browser receives its source text.
 */
export function collect(): Omit<RenderSnapshot, 'url' | 'touch'> {
  const CONTROL =
    'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=link],[role=checkbox],[role=radio],[role=switch],[role=tab],[role=menuitem],[role=option],[role=slider]'
  const width = document.documentElement.clientWidth
  const ids = new Map<Element, number>()
  const elements: RenderElement[] = []
  const plain = (r: DOMRect) => ({ x: r.x, y: r.y, width: r.width, height: r.height })
  const short = (el: Element) => {
    if (el.id && /^[A-Za-z][\w-]*$/.test(el.id)) return `#${el.id}`
    const tag = el.tagName.toLowerCase()
    const slot = el.getAttribute('data-slot')
    if (slot) return `${tag}[data-slot="${slot}"]`
    const cls = [...el.classList].filter((c) => /^[A-Za-z][\w-]*$/.test(c)).slice(0, 2)
    if (cls.length) return `${tag}.${cls.join('.')}`
    const twins = [...(el.parentElement?.children ?? [])].filter((c) => c.tagName === el.tagName)
    return twins.length > 1 ? `${tag}:nth-of-type(${twins.indexOf(el) + 1})` : tag
  }
  const range = document.createRange()
  for (const el of document.body.querySelectorAll('*')) {
    if (el.closest('[aria-hidden="true"],[inert],svg,script,style,template,noscript')) continue
    if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue
    const style = getComputedStyle(el)
    const box = el.getBoundingClientRect()
    // Screen-reader-only text is a 1px box: present, but not painted.
    if (box.width < 2 || box.height < 2) continue
    const own = [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent?.trim())
    const control = el.matches(CONTROL) && style.pointerEvents !== 'none'
    const outside = box.right > width + 1 || box.left < -1
    if (!own.length && !control && !outside) continue
    const boxes = control
      ? [plain(box)]
      : own.flatMap((n) => {
          range.selectNodeContents(n)
          return [...range.getClientRects()].filter((r) => r.width >= 1 && r.height >= 1).map(plain)
        })
    let clipped = false
    const within: number[] = []
    for (let p = el.parentElement; p && p !== document.documentElement; p = p.parentElement) {
      const id = ids.get(p)
      if (id !== undefined) within.push(id)
      if (outside && !clipped && getComputedStyle(p).overflowX !== 'visible') clipped = true
    }
    const hitPad: [number, number, number, number] = [0, 0, 0, 0]
    if (control) {
      for (const pseudo of ['::before', '::after']) {
        const ps = getComputedStyle(el, pseudo)
        if (ps.content === 'none' || ps.position !== 'absolute' || ps.pointerEvents === 'none')
          continue
        ;[ps.left, ps.right, ps.top, ps.bottom].forEach((v, i) => {
          hitPad[i] = Math.max(hitPad[i] as number, -(Number.parseFloat(v) || 0))
        })
      }
    }
    const parent = el.parentElement
    const id = elements.length
    ids.set(el, id)
    elements.push({
      id,
      selector: parent && parent !== document.body ? `${short(parent)} > ${short(el)}` : short(el),
      box: plain(box),
      boxes,
      text: own.length > 0,
      control,
      inline: el.tagName === 'A' && style.display === 'inline',
      within,
      clipped,
      hitPad,
    })
  }
  for (const label of document.querySelectorAll('label')) {
    const from = ids.get(label)
    const to = label.control ? ids.get(label.control) : undefined
    const entry = from === undefined ? undefined : elements[from]
    if (entry && to !== undefined) entry.labelFor = to
  }
  return { width, scrollWidth: document.documentElement.scrollWidth, elements }
}

/** Thrown when the optional `playwright-core` is not installed or no browser starts. */
export class RenderSetupError extends Error {}

export interface RenderOptions {
  widths?: number[]
  /** A Chromium or Chrome executable. Playwright's own browser by default. */
  browser?: string
}

interface Page {
  goto(url: string, options: { waitUntil: string }): Promise<unknown>
  evaluate<T>(fn: () => T): Promise<T>
}
interface Context {
  newPage(): Promise<Page>
  close(): Promise<void>
}
interface Browser {
  newContext(options: object): Promise<Context>
  close(): Promise<void>
}

/** Opens `url` at each width and reports overflow, overlaps and, on touch widths, small targets. */
export async function renderPage(url: string, options: RenderOptions = {}): Promise<Finding[]> {
  const name = 'playwright-core'
  let chromium: { launch(o: object): Promise<Browser> }
  try {
    chromium = (await import(name)).chromium
  } catch {
    throw new RenderSetupError(
      'Render mode needs playwright-core: npm i -D playwright-core, then npx playwright install chromium (or pass --browser <path to Chrome>).',
    )
  }
  let browser: Browser
  try {
    browser = await chromium.launch({ executablePath: options.browser })
  } catch (error) {
    throw new RenderSetupError(
      `Could not start Chromium (${(error as Error).message.split('\n')[0]}). Run npx playwright install chromium, or pass --browser <path to Chrome>.`,
    )
  }
  const out: Finding[] = []
  try {
    for (const width of options.widths ?? [360, 768, 1280]) {
      // Phone widths: a finger, so touch emulation and the 44px check.
      const touch = width < 768
      const context = await browser.newContext({
        viewport: { width, height: 800 },
        isMobile: touch,
        hasTouch: touch,
      })
      try {
        const page = await context.newPage()
        await page.goto(url, { waitUntil: 'networkidle' })
        out.push(...analyzeRender({ ...(await page.evaluate(collect)), url, touch }))
      } finally {
        await context.close()
      }
    }
  } finally {
    await browser.close()
  }
  return out
}
