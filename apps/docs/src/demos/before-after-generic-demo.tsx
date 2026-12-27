// slop-lint-disable
// The "before" on the Before and after page: the devtool landing as a generic generator writes
// it, every habit on purpose. It is a teaching demo, not a registry item; do not copy it.
import { LockIcon, RocketIcon, SparklesIcon, StarIcon, ZapIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'

const fadeUp =
  'animate-in fade-in-0 slide-in-from-bottom-6 duration-700 fill-mode-both motion-reduce:animate-none'

function Eyebrow({ children }: { children: string }) {
  return (
    <p className="font-semibold text-purple-600 text-xs uppercase tracking-widest">{children}</p>
  )
}

function CardRow({ cards }: { cards: { icon: ReactNode; title: string; body: string }[] }) {
  return (
    <div className="mt-10 grid gap-6 md:grid-cols-3">
      {cards.map((card, i) => (
        <div
          key={card.title}
          className={`rounded-2xl border bg-white p-6 shadow-sm transition-transform hover:-translate-y-1 hover:scale-[1.02] dark:bg-zinc-900 ${fadeUp}`}
          style={{ animationDelay: `${i * 120}ms` }}
        >
          <div className="flex size-11 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white">
            {card.icon}
          </div>
          <h3 className="mt-4 font-semibold text-lg">{card.title}</h3>
          <p className="mt-2 text-gray-500 text-sm">{card.body}</p>
        </div>
      ))}
    </div>
  )
}

export default function BeforeAfterGenericDemo() {
  return (
    <div className="w-full overflow-hidden bg-white text-left text-gray-900 dark:bg-zinc-950 dark:text-white">
      <header className="flex items-center justify-between px-6 py-4">
        <span className="flex items-center gap-2 font-bold">
          <span className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-pink-500 text-white">
            <ZapIcon className="size-4" />
          </span>
          ShakeAI
        </span>
        <Button size="sm" className="rounded-full bg-purple-600 hover:bg-purple-700">
          Get started free
        </Button>
      </header>

      <section className="relative px-6 pt-16 pb-20 text-center">
        <div className="absolute top-10 left-1/2 -z-0 size-72 -translate-x-1/2 rounded-full bg-purple-500/30 blur-3xl" />
        <div className={`relative ${fadeUp}`}>
          <Eyebrow>✨ Introducing ShakeAI</Eyebrow>
          <h2 className="mx-auto mt-4 max-w-3xl font-bold text-4xl tracking-tight md:text-6xl">
            Unlock the power of{' '}
            <span className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 bg-clip-text text-transparent">
              seamless testing
            </span>
          </h2>
          <p className="mx-auto mt-6 max-w-xl text-gray-500 text-lg">
            Supercharge your workflow with next-level, AI-powered test intelligence. Effortless
            setup. Revolutionary results.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button className="rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 shadow-[0_0_30px_rgba(168,85,247,0.5)]">
              🚀 Start for free
            </Button>
            <Button variant="outline" className="rounded-full">
              Book a demo
            </Button>
          </div>
        </div>
      </section>

      <section className={`px-6 pb-16 text-center ${fadeUp}`}>
        <p className="text-gray-400 text-sm">Trusted by 10,000+ teams worldwide</p>
        <div className="mt-6 flex flex-wrap justify-center gap-x-10 gap-y-4 font-bold text-gray-400 text-xl">
          <span>Acme</span>
          <span>Globex</span>
          <span>Initech</span>
          <span>Umbrella</span>
          <span>Hooli</span>
        </div>
      </section>

      <section className="px-6 py-16 text-center">
        <Eyebrow>Features</Eyebrow>
        <h2 className={`mt-3 font-bold text-3xl ${fadeUp}`}>Everything you need to ship faster</h2>
        <CardRow
          cards={[
            {
              icon: <ZapIcon className="size-5" />,
              title: 'Lightning fast',
              body: 'Blazing-fast performance that scales with your team.',
            },
            {
              icon: <LockIcon className="size-5" />,
              title: 'Enterprise-grade security',
              body: 'Bank-level security you can trust, out of the box.',
            },
            {
              icon: <SparklesIcon className="size-5" />,
              title: 'AI-powered',
              body: 'Cutting-edge AI that elevates every test run.',
            },
          ]}
        />
      </section>

      <section className="grid grid-cols-3 gap-4 px-6 py-12 text-center">
        {[
          ['10k+', 'Developers'],
          ['99.9%', 'Uptime'],
          ['5x', 'Faster'],
        ].map(([value, label]) => (
          <div key={label} className={fadeUp}>
            <p className="bg-gradient-to-r from-indigo-500 to-pink-500 bg-clip-text font-bold text-3xl text-transparent md:text-5xl">
              {value}
            </p>
            <p className="mt-1 text-gray-500 text-sm">{label}</p>
          </div>
        ))}
      </section>

      <section className="px-6 py-16 text-center">
        <Eyebrow>Why ShakeAI</Eyebrow>
        <h2 className={`mt-3 font-bold text-3xl ${fadeUp}`}>Built for modern teams</h2>
        <CardRow
          cards={[
            {
              icon: <RocketIcon className="size-5" />,
              title: 'Easy to use',
              body: 'An intuitive experience your whole team will love.',
            },
            {
              icon: <span aria-hidden>🔒</span>,
              title: 'Secure by default',
              body: 'Your data is always safe with us.',
            },
            {
              icon: <span aria-hidden>⚡</span>,
              title: 'Seamless integrations',
              body: 'Works with all your favorite tools.',
            },
          ]}
        />
      </section>

      <section className={`px-6 py-16 text-center ${fadeUp}`}>
        <div className="flex justify-center gap-1 text-amber-400">
          {[0, 1, 2, 3, 4].map((i) => (
            <StarIcon key={i} className="size-5 fill-current" />
          ))}
        </div>
        <blockquote className="mx-auto mt-4 max-w-2xl font-medium text-xl">
          “ShakeAI completely revolutionized how our team works. A total game-changer!”
        </blockquote>
        <p className="mt-4 text-gray-500 text-sm">Sarah Johnson, CTO at TechCorp</p>
      </section>

      <section className="mx-6 mb-12 rounded-3xl bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500 px-6 py-14 text-center text-white">
        <Eyebrow>Get started</Eyebrow>
        <h2 className="mt-3 font-bold text-3xl">Ready to elevate your testing?</h2>
        <p className="mt-3 text-white/80">Join thousands of developers today.</p>
        <form className="mx-auto mt-6 flex max-w-sm gap-2" onSubmit={(e) => e.preventDefault()}>
          <input
            aria-label="Email"
            placeholder="Enter your email"
            className="w-0 min-w-0 flex-1 rounded-full bg-white px-4 py-2 text-gray-900"
          />
          <Button type="submit" className="rounded-full bg-white text-purple-700 hover:bg-white/90">
            Subscribe
          </Button>
        </form>
      </section>
    </div>
  )
}
