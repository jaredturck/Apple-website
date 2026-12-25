import { useEffect } from 'react'
import { phones, getPhone } from '../data/phones'
import PhoneArt from '../components/PhoneArt'
import Reveal from '../components/Reveal'

function Card({ title, children, accent, dark = false, className = '' }) {
  return (
    <section
      className={`rounded-[1.75rem] p-7 sm:p-9 ${dark ? 'bg-[#161617] text-white' : 'bg-white card-shadow'} ${className}`}
    >
      {title && (
        <h2 className="mb-5 flex items-center gap-3 text-sm font-bold uppercase tracking-[0.2em]" style={{ color: accent }}>
          <span className="inline-block h-2 w-2 rounded-full" style={{ background: accent }} />
          {title}
        </h2>
      )}
      {children}
    </section>
  )
}

export default function PhonePage({ id, onOpenPhone, onHome }) {
  const phone = getPhone(id) ?? phones[0]
  const idx = phones.findIndex((p) => p.id === phone.id)
  const prev = phones[idx - 1]
  const next = phones[idx + 1]
  const [c0, c1] = phone.accent

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [id])

  return (
    <main>
      {/* ---------- hero ---------- */}
      <section className="relative overflow-hidden bg-black text-white">
        <div
          className="absolute inset-0 opacity-70"
          style={{ background: `radial-gradient(ellipse 55% 50% at 70% 40%, ${c1}40, transparent 70%)` }}
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-6 pt-32 pb-20 lg:grid-cols-2">
          <div>
            <button onClick={onHome} className="text-sm font-medium text-white/60 transition hover:text-white">
              ← Back to the carousel
            </button>
            <p className="mt-10 text-sm font-semibold uppercase tracking-[0.3em]" style={{ color: c0 }}>
              {phone.year} · Icon {idx + 1} of {phones.length}
            </p>
            <h1 className="mt-4 text-6xl font-bold tracking-tight sm:text-7xl">{phone.name}</h1>
            <p className="mt-4 text-2xl font-medium text-white/75">{phone.tagline}</p>
            <p className="mt-7 max-w-lg text-lg leading-relaxed text-white/60">{phone.intro}</p>
            <div className="mt-9 flex flex-wrap gap-3 text-sm">
              <span className="glass-dark rounded-full px-4 py-2">Released {phone.releaseDate}</span>
              <span className="glass-dark rounded-full px-4 py-2">Launched with {phone.os}</span>
              <span className="glass-dark rounded-full px-4 py-2">{phone.launchPrice}</span>
            </div>
          </div>
          <div className="relative mx-auto w-52 sm:w-64 lg:w-72">
            <div
              className="absolute inset-0 -z-0 scale-110 rounded-full blur-3xl"
              style={{ background: `linear-gradient(160deg, ${c0}55, ${c1}33)` }}
            />
            <div className="animate-float-slow relative">
              <PhoneArt phone={phone} />
            </div>
          </div>
        </div>
      </section>

      {/* ---------- cards ---------- */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="grid gap-6 lg:grid-cols-5">
          {/* spec sheet */}
          <Reveal className="lg:col-span-2">
            <Card title="Tech Specs" accent={c1} className="h-full">
              <dl>
                {phone.specs.map(([k, v]) => (
                  <div key={k} className="flex flex-col gap-0.5 border-b border-black/[0.06] py-3 last:border-0">
                    <dt className="text-xs font-semibold uppercase tracking-wider text-[#86868b]">{k}</dt>
                    <dd className="text-[15px] font-medium leading-snug">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-5 rounded-2xl bg-[#f5f5f7] p-4 text-sm leading-relaxed text-[#515154]">
                <span className="font-semibold text-[#1d1d1f]">Announced:</span> {phone.announced}
              </div>
            </Card>
          </Reveal>

          <div className="flex flex-col gap-6 lg:col-span-3">
            <Reveal delay={80}>
              <Card title="The Main Features" accent={c1}>
                <p className="text-[17px] leading-relaxed text-[#333336]">{phone.features}</p>
              </Card>
            </Reveal>
            <Reveal delay={140}>
              <Card title="Why It Was Revolutionary" accent={c0} dark>
                <p className="text-[17px] leading-relaxed text-white/85">{phone.revolutionary}</p>
              </Card>
            </Reveal>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <Reveal>
            <Card title="The Best Things About It" accent={c1} className="h-full">
              <ul className="space-y-3.5">
                {phone.bestThings.map((b) => (
                  <li key={b} className="flex gap-3 text-[16px] leading-relaxed text-[#333336]">
                    <span
                      className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
                      style={{ background: `linear-gradient(135deg, ${c0}, ${c1})` }}
                    >
                      ✓
                    </span>
                    {b}
                  </li>
                ))}
              </ul>
            </Card>
          </Reveal>
          <Reveal delay={100}>
            <Card title="Did You Know?" accent={c0} className="h-full">
              <ul className="space-y-4">
                {phone.funFacts.map((f) => (
                  <li key={f} className="border-l-2 pl-4 text-[15.5px] leading-relaxed text-[#515154]" style={{ borderColor: `${c0}66` }}>
                    {f}
                  </li>
                ))}
              </ul>
            </Card>
          </Reveal>
        </div>

        {/* ---------- timeline nav ---------- */}
        <Reveal delay={80}>
          <nav className="mt-14 grid gap-4 sm:grid-cols-2">
            {prev ? (
              <button
                onClick={() => onOpenPhone(prev.id)}
                className="hover-lift card-shadow group rounded-[1.75rem] bg-white p-6 text-left"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#86868b]">← Previously · {prev.year}</p>
                <p className="mt-2 text-2xl font-bold tracking-tight group-hover:underline">{prev.name}</p>
                <p className="mt-1 text-[#86868b]">{prev.tagline}</p>
              </button>
            ) : (
              <div className="rounded-[1.75rem] bg-[#f5f5f7] p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#86868b]">The beginning</p>
                <p className="mt-2 text-2xl font-bold tracking-tight">Where it all started</p>
                <p className="mt-1 text-[#86868b]">There was no iPhone before this one.</p>
              </div>
            )}
            {next ? (
              <button
                onClick={() => onOpenPhone(next.id)}
                className="hover-lift card-shadow group rounded-[1.75rem] bg-[#161617] p-6 text-right text-white"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/50">Next · {next.year} →</p>
                <p className="mt-2 text-2xl font-bold tracking-tight group-hover:underline">{next.name}</p>
                <p className="mt-1 text-white/60">{next.tagline}</p>
              </button>
            ) : (
              <div className="rounded-[1.75rem] bg-[#161617] p-6 text-right text-white">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/50">The story so far</p>
                <p className="mt-2 text-2xl font-bold tracking-tight">The latest chapter</p>
                <p className="mt-1 text-white/60">What comes next? Only Apple knows.</p>
              </div>
            )}
          </nav>
        </Reveal>
      </section>
    </main>
  )
}
