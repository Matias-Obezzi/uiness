<div align="center">

<img src="https://raw.githubusercontent.com/Matias-Obezzi/uiness/main/assets/logo.png" alt="" width="72" height="72" />

</div>

# @uiness/slop-lint

Finds the patterns that make AI-generated interfaces look alike: gradient text, the purple palette, glows, eyebrows over every heading, rows of three icon cards, filler copy, proof with no source. In your source files, and in a rendered page at phone widths. No dependencies.

[Documentation](https://uiness.vercel.app/docs/slop-lint) · [GitHub](https://github.com/Matias-Obezzi/uiness)

```bash
npx @uiness/slop-lint src
```

## Usage

```bash
slop-lint                          # the current folder
slop-lint src "app/**/*.tsx"       # folders, files and globs
slop-lint --rule raw-color         # one rule
slop-lint --ignore-rule eyebrow    # every rule but one
slop-lint --format github          # annotations on a pull request
slop-lint --format sarif > slop.sarif
slop-lint --max-warnings 0         # fail on warnings too
slop-lint --list-rules
```

It reads `.tsx`, `.jsx`, `.ts`, `.js`, `.html`, `.vue`, `.svelte`, `.astro`, `.css` and `.mdx` files, and skips `node_modules`, build output, tests and anything in `.slop-lintignore` (one glob per line) or `--ignore <glob>`. It exits with 1 when it finds an error, or more warnings than `--max-warnings`, and with 2 on bad usage.

From code:

```ts
import { lint, rules } from '@uiness/slop-lint'

const findings = lint(['src'])
const inline = lint({ text: '<h1 className="bg-clip-text text-transparent">Hi</h1>', file: 'hero.tsx' })
// [{ ruleId: 'gradient-text', severity: 'error', message: '…', file: 'hero.tsx', line: 1, column: 16 }]
```

## Rules

| Rule | Severity | Looks for |
| --- | --- | --- |
| `gradient-text` | error | `bg-clip-text` with `text-transparent`. |
| `default-ai-palette` | error | Purple, violet, indigo, fuchsia or pink gradients. |
| `glow` | error | Blurred colored blobs, `shadow-[0_0_…]` glows. |
| `raw-color` | warn | Hex and rgb in classes, `bg-white`, `bg-black`, gray palettes. Names the theme token to use. |
| `eyebrow` | warn | A short uppercase, letter-spaced line right before a heading. |
| `icon-card-row` | warn | Three columns of cards, each starting with an icon tile. |
| `motion-everywhere` | warn | Entrance animations on sections, `whileInView`, `hover:scale-*`, `hover:-translate-y-*`. |
| `filler-copy` | warn | "Seamless", "effortless", "supercharge", "unlock the power of", lorem ipsum. |
| `fake-proof` | warn | "Trusted by", "10k+ users", five-star rows with no source. |
| `emoji-icons` | warn | Emoji as feature icons or at the start of headings. |
| `smooth-gradient` | warn | A smooth gradient filling a surface or the page, with no texture in the file. |

Turn a rule off for one line or a whole file, in any comment syntax:

```tsx
{/* slop-lint-disable-next-line raw-color */}
<img className="bg-white" src="/logo.png" alt="Acme" />

// slop-lint-disable motion-everywhere -- the whole page is a motion demo
```

## Render mode

```bash
npm i -D playwright-core && npx playwright install chromium
slop-lint --render http://localhost:3000 --widths 360,768,1280
```

Opens the page at each width (under 768px as a phone with touch) and reports horizontal overflow with the element that causes it, text and controls painted on top of each other, and controls under 44px on phone widths. `--browser <path>` uses another Chromium or Chrome. `playwright-core` is optional: source mode never loads it.

## License

MIT
