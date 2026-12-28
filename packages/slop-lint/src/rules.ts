import { type Source, type Span, type Token, tokens } from './scan'

export type Severity = 'error' | 'warn'

/** Where a rule matched, and the message when it depends on what matched. */
export interface Hit {
  index: number
  message?: string
}

export interface Rule {
  id: string
  severity: Severity
  /** What the rule looks for, in a few words. */
  title: string
  /** What it is and what to do instead. */
  message: string
  /** `source` rules read files, `render` rules read a page in a browser. */
  kind: 'source' | 'render'
  url: string
  check?: (source: Source) => Hit[]
}

const DOCS = 'https://uiness.vercel.app/docs/slop-lint'

const has = (list: Token[], re: RegExp) => list.find((t) => re.test(t.base))

/** Runs `fn` over the tokens of every class span and collects its hits. */
const eachClass = (src: Source, fn: (list: Token[], span: Span) => Hit | Hit[] | undefined) =>
  src.classes.flatMap((span) => {
    const list = tokens(span)
    return list.length ? (fn(list, span) ?? []) : []
  })

const matches = (spans: Span[], re: RegExp, message?: (m: RegExpMatchArray) => string) =>
  spans.flatMap((s) =>
    [...s.value.matchAll(re)].map((m) => ({
      index: s.start + (m.index ?? 0),
      message: message?.(m),
    })),
  )

const all = (text: string, re: RegExp) =>
  [...text.matchAll(re)].map((m) => ({ index: m.index ?? 0 }))

// ---------------------------------------------------------------------------------------------

const AI_HUES = 'purple|violet|indigo|fuchsia|pink'
const GRAYS = 'slate|gray|zinc|neutral|stone'
const COLOR_PREFIX =
  'bg|text|border(?:-[xytrblse])?|ring|outline|fill|stroke|divide|decoration|placeholder|caret|accent|shadow|from|via|to'
const NAMED = new RegExp(
  `^(${COLOR_PREFIX})-(white|black|(?:${GRAYS}|${AI_HUES})-(?:50|[1-9]00|950))(?:\\/[\\w.\\[\\]]+)?$`,
)
const ARBITRARY = new RegExp(
  `^(${COLOR_PREFIX})-\\[(?:color:)?(#[0-9a-fA-F]{3,8}|(?:rgba?|hsla?|oklch|oklab)\\()`,
)

/** The theme token to use instead of a raw color. */
function tokenFor(prefix: string, color: string): string {
  const [hue = '', shadeText = '500'] = color.split('-')
  const shade = Number(shadeText)
  const p = prefix.startsWith('border') ? 'border' : prefix
  if (p === 'border' || p === 'divide') return '`border-border` (plain `border`)'
  if (p === 'ring' || p === 'outline') return '`ring-ring`'
  if (hue === 'white')
    return p === 'text'
      ? '`text-background` or `text-primary-foreground`'
      : `\`${p}-background\` or \`${p}-card\``
  if (hue === 'black') return p === 'text' ? '`text-foreground`' : `\`${p}-foreground\``
  if (new RegExp(`^(${GRAYS})$`).test(hue)) {
    if (p === 'text') return shade >= 700 ? '`text-foreground`' : '`text-muted-foreground`'
    if (p === 'bg') return shade >= 800 ? '`bg-foreground` or `bg-primary`' : '`bg-muted`'
    return `\`${p}-muted-foreground\``
  }
  return `\`${p}-primary\`, or \`--chart-1\` to \`--chart-5\` for data`
}

const SECTION = /^(section|header|footer|main|article|aside|[A-Z]\w*Section)$/
const ENTRANCE =
  /^(animate-in|fade-in(-\d+)?|fade-up|slide-in-from-[\w-]+|zoom-in(-\d+)?|animate-(fade|slide|reveal|rise|float)[\w-]*|animate-\[(fade|slide|reveal|rise)[^\]]*\])$/
// "Unlock", "elevate" and "empower" have honest uses (unlock a device, elevated permissions), so
// only their marketing phrasing counts.
const FILLER = new RegExp(
  [
    'seamless(?:ly)?',
    'effortless(?:ly)?',
    'supercharg(?:e|es|ed|ing)',
    'revolutioni[sz](?:e|es|ed|ing)',
    'next-level',
    'cutting-edge',
    'game-?chang(?:er|ing)',
    'unleash(?:es|ed|ing)?',
    'lorem ipsum',
    'the power of',
    'unlock(?:s|ing)? (?:the (?:power|full|true|potential|secrets?)|your (?:potential|team|business|productivity|creativity|growth|full)|new (?:possibilities|levels|heights)|endless|limitless)',
    'elevat(?:e|es|ing) (?:your|the)',
    'empower(?:s|ing)? (?:you|your|teams|developers|businesses|creators|people|everyone)',
  ]
    .map((w) => `\\b${w}\\b`)
    .join('|'),
  'gi',
)
const PROOF_NOUNS =
  'users|customers|developers|teams|companies|businesses|clients|creators|downloads|installs|members|people|reviews'
const PROOF = new RegExp(
  `\\b(?:trusted|loved) by\\b|(?:^|[\\s(])\\+?\\d[\\d,.]*\\s?[kKmM]?\\+\\s+(?:happy |active |satisfied )?(?:${PROOF_NOUNS})\\b|\\+\\s?\\d[\\d,.]*\\s?[kKmM]?\\s+(?:happy |active |satisfied )?(?:${PROOF_NOUNS})\\b|(?:[★⭐]\\uFE0F?){5}`,
  'i',
)
// Pictographs from the emoji blocks; stars and check marks are left out, they are text symbols.
const EMOJI =
  '(?:(?![\\u2605\\u2606\\u2713-\\u2718])[\\u{1F300}-\\u{1FAFF}\\u{1F000}-\\u{1F2FF}\\u{2600}-\\u{27BF}\\u{2B50}\\u{2B55}])'
const HEADING = '(?:h[1-6]|[A-Z]\\w*(?:Title|Heading))'
const GRADIENT_CLASS =
  /^bg-(gradient-to-|linear-|radial|conic|\[(?:repeating-)?(?:linear|radial|conic)-gradient)/
const TEXTURE =
  /GradientSurface|MeshGradient|NoiseTexture|noise|grain|feTurbulence|halftone|dither|fluted/i

function isTile(list: Token[]): boolean {
  // At least 2rem: smaller ones are bullets and check marks.
  const big = (n: string | undefined) => Number(n) >= 8 && Number(n) <= 20
  const size =
    list.some((t) => big(/^size-(\d+(?:\.\d+)?)$/.exec(t.base)?.[1])) ||
    list.some((t) => Number(/^size-\[(\d+)px\]$/.exec(t.base)?.[1]) >= 32) ||
    list.some((h) => {
      const m = /^h-(\d+)$/.exec(h.base)
      return m && big(m[1]) && list.some((w) => w.base === `w-${m[1]}`)
    })
  const centered =
    (has(list, /^items-center$/) && has(list, /^justify-center$/)) ||
    has(list, /^place-(items|content)-center$/)
  return !!(size && centered && has(list, /^rounded/) && has(list, /^bg-(?!clip|transparent)/))
}

/** Where the element that carries a class attribute closes, roughly: same-name tags are counted. */
function elementEnd(code: string, span: Span): number {
  const limit = span.end + 4000
  if (!span.tag) return limit
  const re = new RegExp(`<(/?)${span.tag.replace(/\./g, '\\.')}(?=[\\s>/])(?:[^>]|=>)*?(/?)>`, 'g')
  re.lastIndex = span.tagAt ?? span.start
  let depth = 0
  for (let m = re.exec(code); m && m.index < limit; m = re.exec(code)) {
    if (m[2]) continue
    depth += m[1] ? -1 : 1
    if (depth === 0) return m.index
  }
  return limit
}

export const rules: Rule[] = [
  {
    id: 'gradient-text',
    severity: 'error',
    kind: 'source',
    title: 'Gradient text',
    message:
      'Gradient text (`bg-clip-text` with `text-transparent`) is the most common sign of a generated page. Use `text-foreground`, and the theme’s `primary` once for the thing to click.',
    url: `${DOCS}#gradient-text`,
    check: (src) => [
      ...eachClass(src, (list) => {
        const clip = has(list, /^bg-clip-text$/)
        return clip && has(list, /^text-transparent$/) ? { index: clip.index } : undefined
      }),
      ...[...src.code.matchAll(/\{[^{}]*\}/g)].flatMap((block) => {
        const body = block[0]
        const clip = /background-clip:\s*text/.exec(body)
        return clip && /(?:text-fill-color|[^-]color):\s*transparent/.test(body)
          ? [{ index: (block.index ?? 0) + clip.index }]
          : []
      }),
    ],
  },
  {
    id: 'default-ai-palette',
    severity: 'error',
    kind: 'source',
    title: 'The default AI palette',
    message:
      'A purple, violet, indigo or pink gradient: the palette every generator reaches for. Use the theme’s colors (`bg-primary`, `bg-muted`) or a gradient that comes from your brand.',
    url: `${DOCS}#default-ai-palette`,
    check: (src) => [
      ...eachClass(src, (list) => {
        const stop = has(list, new RegExp(`^(from|via|to)-(${AI_HUES})-\\d+`))
        // A warm or green stop makes another gradient (a sunset, the Instagram ring).
        const warm = has(
          list,
          /^(from|via|to)-(red|orange|amber|yellow|lime|green|emerald|teal|rose)-/,
        )
        return stop && !warm ? { index: stop.index } : undefined
      }),
      ...all(
        src.code,
        /(?:linear|radial|conic)-gradient\((?=[^;]*?(?:purple|violet|indigo|fuchsia|magenta|#(?:8b5cf6|7c3aed|a855f7|9333ea|6366f1|4f46e5|ec4899|db2777|d946ef)\b))/gi,
      ),
    ],
  },
  {
    id: 'raw-color',
    severity: 'warn',
    kind: 'source',
    title: 'Raw colors',
    message: 'A raw color ignores dark mode and custom themes. Use a theme token.',
    url: `${DOCS}#raw-color`,
    check: (src) =>
      eachClass(src, (list) => {
        // A full-screen scrim is dark in every theme on purpose.
        const scrim = has(list, /^fixed$/) && has(list, /^inset-0$/)
        // White or black text on a gradient, an image or a custom color: the surface is not themed either.
        const custom = has(list, /^(bg-(linear|gradient|radial|conic|\[|\(|black|white)|from-)/)
        return list.flatMap((t) => {
          // Print is black on white on purpose.
          if (t.variants.includes('print')) return []
          const named = NAMED.exec(t.base)
          if (named) {
            const [, prefix = '', color = ''] = named
            if (/^(from|via|to)$/.test(prefix) && new RegExp(`^(${AI_HUES})-`).test(color))
              return []
            // Translucent white and black sit over photos, video and scrims, where the theme does not reach.
            if (/^(white|black)$/.test(color) && t.base.includes('/')) return []
            if (color === 'black' && (prefix === 'shadow' || (scrim && prefix === 'bg'))) return []
            if (prefix === 'text' && /^(white|black)$/.test(color) && custom) return []
            return [
              {
                index: t.index,
                message: `\`${t.base}\` is a raw color: it ignores dark mode and custom themes. Use ${tokenFor(prefix, color)}.`,
              },
            ]
          }
          const arbitrary = ARBITRARY.exec(t.base)
          return arbitrary
            ? [
                {
                  index: t.index,
                  message: `\`${t.base}\` is a raw color: it ignores dark mode and custom themes. Use a theme token (${tokenFor(arbitrary[1] ?? 'bg', 'x-500')}) or a CSS variable of the theme.`,
                },
              ]
            : []
        })
      }),
  },
  {
    id: 'glow',
    severity: 'warn',
    kind: 'source',
    title: 'Glows',
    message:
      'A colored glow behind a card or heading, there for no reason. Remove it, or give the surface `bg-card` and a `border`.',
    url: `${DOCS}#glow`,
    check: (src) => [
      ...eachClass(src, (list) => {
        const out: Hit[] = list
          .filter(
            (t) =>
              /^(drop-)?shadow-\[0(px)?_0(px)?_(?!0(px)?[_\]])/.test(t.base) &&
              // A black or gray shadow is shading, not a glow.
              !/(rgba?\(0[_,\s]+0[_,\s]+0|#000|black|_(var\(--(foreground|border|shadow)))/.test(
                t.base,
              ),
          )
          .map((t) => ({ index: t.index }))
        const blur = list.find(
          (t) =>
            /^blur-(2xl|3xl)$/.test(t.base) ||
            Number(/^blur-\[(\d+)px\]$/.exec(t.base)?.[1] ?? 0) >= 40,
        )
        const positioned = has(list, /^(absolute|fixed)$/)
        const colored = has(
          list,
          /^(bg-(?!clip|transparent|none|cover|contain|center|no-repeat|repeat)|from-|via-|to-)/,
        )
        if (blur && positioned && colored) out.push({ index: blur.index })
        return out
      }),
      ...all(src.code, /(?:box|text)-shadow:\s*0(?:px)?\s+0(?:px)?\s+(?!0(?:px)?[\s;,)])\d/g),
    ],
  },
  {
    id: 'eyebrow',
    severity: 'warn',
    kind: 'source',
    title: 'Eyebrows',
    message:
      'A short uppercase label above a heading, the most common tell of a template. Remove it, unless it says something specific: a version, a date, a status.',
    url: `${DOCS}#eyebrow`,
    check: (src) => [
      ...src.classes.flatMap((span) => {
        const list = tokens(span)
        if (!has(list, /^uppercase$/) || !has(list, /^tracking-(wide|wider|widest|\[(?!-))/))
          return []
        const rest = src.code.slice(span.end, span.end + 600)
        const m = new RegExp(
          `^[^>]*?[^=]>([^<]{1,60})</[\\w.]+>([\\s\\w.(){}&|?:!]{0,120}?)<${HEADING}\\b`,
        ).exec(rest)
        if (!m) return []
        // A label that carries information (a version, a date, a status) is not an eyebrow.
        const informative =
          /^\s*\{\s*[\w.?]*?(version|release|date|time|season|status|step|domain|category|section|horizon|year|month|day)\w*\s*\}\s*$/i
        if (informative.test(m[1] ?? '')) return []
        const words = (m[1] ?? '').replace(/\{[^}]*\}/g, ' x ').trim()
        return words && words.split(/\s+/).length <= 6 ? [{ index: span.start }] : []
      }),
      ...all(src.code, /\beyebrow=(?:"[^"]|'[^']|\{\s*["'`][^"'`])/g),
    ],
  },
  {
    id: 'icon-card-row',
    severity: 'warn',
    kind: 'source',
    title: 'Rows of icon cards',
    message:
      'Three columns of cards, each starting with an icon in a rounded tile: three features said the same way. Turn them into what the content is: a list with bold leads, a table, or one wide visual with captions.',
    url: `${DOCS}#icon-card-row`,
    check: (src) =>
      src.classes.flatMap((span) => {
        const grid = span.tag && tokens(span).find((t) => t.base === 'grid-cols-3')
        if (!grid) return []
        const window = { start: span.end, end: elementEnd(src.code, span) }
        const tiles = src.classes.filter((s) => {
          if (s.start < window.start || s.start > window.end || !isTile(tokens(s))) return false
          // The tile holds an icon: a component, `item.icon`, `{icon}` or an emoji.
          const after = src.code.slice(s.end, s.end + 160)
          return new RegExp(
            `^[^<]*?>\\s*(?:<[A-Z][\\w.]*|<\\w+\\.icon\\b|\\{\\s*[\\w.]*icon\\b|${EMOJI})`,
            'iu',
          ).test(after)
        })
        const first = tiles[0]
        if (!first) return []
        const mapped = src.code.slice(span.end, first.start).includes('.map(')
        return tiles.length >= 3 || mapped ? [{ index: grid.index }] : []
      }),
  },
  {
    id: 'motion-everywhere',
    severity: 'warn',
    kind: 'source',
    title: 'Motion everywhere',
    message:
      'Entrance animations on sections and scaling on hover: every section moves, so nothing means anything. Remove them; keep motion that explains or answers the pointer, and respect `prefers-reduced-motion`.',
    url: `${DOCS}#motion-everywhere`,
    check: (src) => [
      ...all(src.code, /\bwhileInView\b/g),
      ...eachClass(src, (list, span) => {
        // Rendered on a condition, it enters on a change of state: a panel opening, not a page loading.
        const onChange = /(&&|\?|:)\s*\(?\s*$/.test(
          src.code.slice(Math.max(0, (span.tagAt ?? 0) - 40), span.tagAt),
        )
        const hit = list.find((t) => {
          const v = t.variants.join(':')
          if (t.variants.at(-1) === 'hover' && /^(scale-(?!100\b)|-translate-y-)/.test(t.base))
            return true
          return (
            !onChange &&
            !/data-|open|closed|group-|peer-/.test(v) &&
            ENTRANCE.test(t.base) &&
            SECTION.test(span.tag ?? '')
          )
        })
        return hit ? { index: hit.index } : undefined
      }),
    ],
  },
  {
    id: 'filler-copy',
    severity: 'warn',
    kind: 'source',
    title: 'Filler copy',
    message:
      'Words that could be on any product. Say the specific claim, the number, or what the user gets.',
    url: `${DOCS}#filler-copy`,
    check: (src) =>
      matches(
        src.texts,
        FILLER,
        (m) =>
          `“${m[0]}” could be on any product. Say the specific claim, the number, or what the user gets.`,
      ),
  },
  {
    id: 'fake-proof',
    severity: 'warn',
    kind: 'source',
    title: 'Proof with no source',
    message:
      'Social proof with no source: “Trusted by”, “10k+ users”, a row of five stars. Use real numbers with their source, or remove it.',
    url: `${DOCS}#fake-proof`,
    check: (src) => {
      const near = (i: number) =>
        /\b(source|cite)\b/i.test(src.code.slice(Math.max(0, i - 300), i + 300))
      const stars = [
        ...all(
          src.code,
          /(?:Array\(5\)|length:\s*5\b|\[1,\s*2,\s*3,\s*4,\s*5\])(?=[\s\S]{0,200}?<\w*Star(?:Icon)?\b)/g,
        ),
        ...all(src.code, /<\w*Star(?:Icon)?\b(?=(?:[\s\S]{0,120}?<\w*Star(?:Icon)?\b){4})/g),
      ].filter((h, k, list) => !list.slice(0, k).some((o) => Math.abs(o.index - h.index) < 600))
      const claims = src.texts.flatMap((t) => {
        const m = new RegExp(PROOF.source, 'i').exec(t.value)
        return m ? [{ index: t.start + m.index }] : []
      })
      return [...claims, ...stars].filter((h) => !near(h.index))
    },
  },
  {
    id: 'emoji-icons',
    severity: 'warn',
    kind: 'source',
    title: 'Emoji as icons',
    message:
      'An emoji used as a feature icon or at the start of a heading. Use an icon from your set (lucide-react), or nothing.',
    url: `${DOCS}#emoji-icons`,
    check: (src) => {
      const emojiAt = (re: RegExp) =>
        [...src.code.matchAll(re)].map((m) => ({
          index: (m.index ?? 0) + m[0].search(new RegExp(EMOJI, 'u')),
        }))
      return [
        ...emojiAt(new RegExp(`\\bicon\\s*[:=]\\s*\\{?\\s*["'\`]\\s*${EMOJI}`, 'gu')),
        ...emojiAt(new RegExp(`<${HEADING}\\b[^>]*>\\s*(?:<[^>]*>\\s*)*${EMOJI}`, 'gu')),
        ...emojiAt(
          new RegExp(`>\\s*${EMOJI}[\\uFE0F\\u200D\\s]*</[\\w.]+>\\s*<${HEADING}\\b`, 'gu'),
        ),
        ...(/\.mdx$/i.test(src.file) ? emojiAt(new RegExp(`^#{1,6}\\s+${EMOJI}`, 'gmu')) : []),
      ]
    },
  },
  {
    id: 'smooth-gradient',
    severity: 'warn',
    kind: 'source',
    title: 'Smooth gradients on big surfaces',
    message:
      'A perfectly smooth gradient across a whole surface looks like plastic, a common sign of a generated page. Add texture (the `gradient-surface` or `noise-texture` components, grain, halftone) or use a flat color.',
    url: `${DOCS}#smooth-gradient`,
    check: (src) => {
      if (TEXTURE.test(src.text)) return []
      const gradient = /(?:linear|radial|conic)-gradient\(/
      const fills = (list: Token[]) =>
        has(list, /^(-?inset-(?![xyse]-)[\w.[\]-]+|size-full|(min-)?h-(screen|dvh|svh|lvh))$/) ||
        (has(list, /^h-full$/) && has(list, /^w-full$/))
      const fromClasses = eachClass(src, (list, span) => {
        const g = has(list, GRADIENT_CLASS)
        if (!g || !fills(list)) return undefined
        // Not surfaces: text gradients, controls and labels, discs, blurred glows, images, and
        // fades to transparent or translucent black or white, which are scrims over something else.
        const skip =
          has(list, /^(bg-clip-text|rounded-full|blur(-.+)?)$/) ||
          /^(a|button|span|svg|path|circle|rect)$/.test(span.tag ?? '') ||
          list.some((t) => /url\(|transparent/.test(t.base)) ||
          has(list, /^(from|via|to)-([\w-]+\/0|(black|white)\/[\w.[\]]+)$/)
        return skip ? undefined : { index: g.index }
      })
      // Inline styles: a background gradient on an element with a filling class.
      const attrs = src.classes.filter((s) => s.tag)
      const fromStyles = src.css
        ? []
        : [...src.code.matchAll(new RegExp(gradient.source, 'g'))].flatMap((m) => {
            const i = m.index ?? 0
            if (!/background(?:-image)?\s*:\s*['"`]?$/.test(src.code.slice(i - 40, i))) return []
            const open = src.code.lastIndexOf('<', i)
            const own = attrs.find((s) => s.tagAt === open)
            const style = src.code.slice(i, src.code.indexOf('>', i) + 1 || i + 300)
            return own && fills(tokens(own)) && !/url\(|transparent/.test(style)
              ? [{ index: i }]
              : []
          })
      // CSS on the page itself.
      const fromCss = [...src.code.matchAll(/([^{};]*)\{([^{}]*)\}/g)].flatMap((m) => {
        const page = (m[1] ?? '').split(',').some((s) => /^(html|body|:root)$/.test(s.trim()))
        const body = m[2] ?? ''
        const g = gradient.exec(body)
        return page && g && !/url\(/.test(body)
          ? [{ index: (m.index ?? 0) + (m[1] ?? '').length + 1 + g.index }]
          : []
      })
      return [...fromClasses, ...fromStyles, ...fromCss]
    },
  },
  {
    id: 'overflow',
    severity: 'error',
    kind: 'render',
    title: 'Horizontal overflow',
    message:
      'The page is wider than the screen, so it scrolls sideways. Let the widest element wrap or shrink.',
    url: `${DOCS}#overflow`,
  },
  {
    id: 'overlap',
    severity: 'error',
    kind: 'render',
    title: 'Things on top of each other',
    message: 'Two pieces of text or controls are painted on top of each other. Give them room.',
    url: `${DOCS}#overlap`,
  },
  {
    id: 'small-target',
    severity: 'warn',
    kind: 'render',
    title: 'Small touch targets',
    message: 'A control smaller than 44px is hard to hit with a finger. Grow its hit area.',
    url: `${DOCS}#small-target`,
  },
]
