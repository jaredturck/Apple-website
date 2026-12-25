import { useCallback, useState } from 'react'
import { phones } from '../data/phones'
import Carousel3D from '../components/Carousel3D'
import PhoneArt from '../components/PhoneArt'
import Reveal from '../components/Reveal'
import { testPixelSrc } from '../assets/testPixel'

const compareRows = [
  ['Display', '3.5″ LCD · 320 × 480', '6.3″ OLED · ProMotion 120 Hz'],
  ['Chip', 'Samsung ARM at 412 MHz', 'Apple A19'],
  ['Camera', '2 MP, photos only', 'Dual 48 MP Fusion cameras'],
  ['Front camera', 'None', 'Center Stage, auto-framing'],
  ['Storage', '4–16 GB', '256–512 GB'],
  ['Unlock', 'Slide to unlock', 'Face ID'],
  ['Internet', 'EDGE (2.5G)', '5G'],
  ['App Store', "Didn't exist yet", 'Millions of apps'],
  ['Launch price', '$499', 'From $799'],
]

export default function Home({ onOpenPhone }) {
  const [active, setActive] = useState(2)
  const phone = phones[active]

  const handleSelect = useCallback(
    (id) => onOpenPhone(id),
    [onOpenPhone]
  )

  return (
    <main>
      {/* ================= HERO ================= */}
      <section className="relative overflow-hidden bg-black text-white">
        <div
          className="absolute inset-0 opacity-70 animate-hero-drift"
          style={{
            background:
              'radial-gradient(ellipse 80% 55% at 20% 0%, rgba(94,92,230,0.65), transparent 60%), radial-gradient(ellipse 70% 50% at 85% 15%, rgba(191,90,242,0.6), transparent 60%), radial-gradient(ellipse 90% 60% at 50% 110%, rgba(41,151,255,0.5), transparent 65%)',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black" />
        <div className="relative mx-auto max-w-6xl px-6 pt-36 pb-28 text-center sm:pt-44">
          <Reveal>
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-white/60">
              2007 — 2025 · Six icons
            </p>
          </Reveal>
          <Reveal delay={120}>
            <h1 className="mt-6 text-6xl font-bold leading-[1.02] tracking-tight sm:text-8xl">
              Every generation.
              <br />
              <span className="text-gradient animate-shimmer">One icon.</span>
            </h1>
          </Reveal>
          <Reveal delay={240}>
            <p className="mx-auto mt-7 max-w-2xl text-xl leading-relaxed text-white/70 sm:text-2xl">
              A love letter to the iPhone — from the little glass slab that changed
              the world in 2007 to the iPhone 17. Drag through history below,
              and tap any phone to step into its story.
            </p>
          </Reveal>
          <Reveal delay={360}>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <a
                href="#carousel"
                className="rounded-full bg-[#2997ff] px-7 py-3 text-base font-medium text-white transition hover:bg-[#2f9dff] hover:scale-[1.03]"
              >
                Explore the carousel
              </a>
              <a href="#lineup" className="rounded-full border border-white/30 px-7 py-3 text-base font-medium text-white/90 backdrop-blur transition hover:bg-white/10">
                Meet the six
              </a>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ================= 3D CAROUSEL ================= */}
      <section id="carousel" className="relative overflow-hidden bg-black text-white">
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            background: `radial-gradient(ellipse 60% 45% at 50% 42%, ${phone.accent[1]}33, transparent 70%)`,
            transition: 'background 1s ease',
          }}
        />
        <div className="relative mx-auto max-w-6xl px-6 pt-24 text-center">
          <Reveal>
            <h2 className="text-4xl font-bold tracking-tight sm:text-6xl">
              The <span className="text-gradient">Carousel</span> of Icons
            </h2>
          </Reveal>
          <Reveal delay={120}>
            <p className="mx-auto mt-4 max-w-xl text-lg text-white/60">
              Six landmark iPhones, modelled in 3D. Drag or scroll to travel
              through the years — click a phone to open its story.
            </p>
          </Reveal>
        </div>

        <div className="relative h-[480px] sm:h-[560px]">
          <Carousel3D activeIndex={active} onIndexChange={setActive} onSelect={handleSelect} />
        </div>

        {/* overlay UI */}
        <div className="relative mx-auto max-w-3xl px-6 pb-20 text-center">
          <div key={phone.id} className="reveal is-visible">
            <p className="text-sm font-semibold uppercase tracking-[0.25em]" style={{ color: phone.accent[0] }}>
              {phone.year}
            </p>
            <h3 className="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">{phone.name}</h3>
            <p className="mt-3 text-lg text-white/60">{phone.tagline}</p>
            <button
              onClick={() => onOpenPhone(phone.id)}
              className="mt-6 rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-black transition hover:scale-105"
            >
              Explore {phone.name} →
            </button>
          </div>

          <div className="mt-10 flex items-center justify-center gap-5">
            <button
              onClick={() => setActive(Math.max(0, active - 1))}
              disabled={active === 0}
              className="glass-dark flex h-11 w-11 items-center justify-center rounded-full text-xl text-white transition enabled:hover:scale-110 disabled:opacity-30"
              aria-label="Previous iPhone"
            >
              ‹
            </button>
            <div className="flex gap-2.5">
              {phones.map((p, i) => (
                <button
                  key={p.id}
                  onClick={() => setActive(i)}
                  aria-label={`Show ${p.name}`}
                  className="h-2.5 rounded-full transition-all duration-500"
                  style={{
                    width: i === active ? 30 : 10,
                    background: i === active ? p.accent[0] : 'rgba(255,255,255,0.3)',
                  }}
                />
              ))}
            </div>
            <button
              onClick={() => setActive(Math.min(phones.length - 1, active + 1))}
              disabled={active === phones.length - 1}
              className="glass-dark flex h-11 w-11 items-center justify-center rounded-full text-xl text-white transition enabled:hover:scale-110 disabled:opacity-30"
              aria-label="Next iPhone"
            >
              ›
            </button>
          </div>
        </div>
      </section>

      {/* ================= THE LINE-UP ================= */}
      <section id="lineup" className="mx-auto max-w-6xl px-6 py-28">
        <Reveal className="text-center">
          <h2 className="text-4xl font-bold tracking-tight sm:text-6xl">The Line-Up</h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-[#86868b]">
            Not every iPhone — the turning points. Six moments when Apple
            changed what a phone is.
          </p>
        </Reveal>
        <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {phones.map((p, i) => (
            <Reveal key={p.id} delay={i * 80}>
              <button
                onClick={() => onOpenPhone(p.id)}
                className="hover-lift card-shadow group block w-full overflow-hidden rounded-[1.75rem] bg-white text-left"
              >
                <div
                  className="relative flex h-64 items-end justify-center overflow-hidden"
                  style={{ background: `linear-gradient(160deg, #101014, #1d1d24 60%, ${p.accent[1]}55)` }}
                >
                  <div className="absolute top-5 left-6 text-5xl font-bold text-white/15">{p.year}</div>
                  <div className="w-28 translate-y-8 transition-transform duration-500 group-hover:translate-y-4 group-hover:scale-[1.04]">
                    <PhoneArt phone={p} />
                  </div>
                </div>
                <div className="p-6">
                  <h3 className="text-2xl font-bold tracking-tight">{p.name}</h3>
                  <p className="mt-1 text-[#86868b]">{p.tagline}</p>
                  <p className="mt-4 text-sm font-medium" style={{ color: p.accent[1] }}>
                    Discover its story →
                  </p>
                </div>
              </button>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ================= STORY / LIFESTYLE ================= */}
      <section className="bg-[#f5f5f7]">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-28 lg:grid-cols-2">
          <Reveal>
            <div
              className="relative flex min-h-[320px] items-end justify-center overflow-hidden rounded-[2rem] card-shadow-lg"
              style={{ background: 'linear-gradient(160deg, #f6c177, #eb6f92 55%, #7c5cbf)' }}
            >
              <div className="absolute top-6 left-7 text-6xl font-bold text-white/20">{phones[5].year}</div>
              <div className="w-44 translate-y-10">
                <PhoneArt phone={phones[5]} />
              </div>
            </div>
          </Reveal>
          <div>
            <Reveal>
              <h2 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
                More than a phone.
                <br />
                <span className="text-gradient-warm">A companion.</span>
              </h2>
            </Reveal>
            <Reveal delay={120}>
              <p className="mt-6 text-lg leading-relaxed text-[#515154]">
                The iPhone became the camera we always have with us, the map in
                our pocket, the way we talk to the people we love. It holds our
                photos, our music, our memories. Apple’s obsession was never
                really about specifications — it was about how technology
                should <em>feel</em>: simple, beautiful, human.
              </p>
            </Reveal>
            <Reveal delay={220}>
              <p className="mt-4 text-lg leading-relaxed text-[#515154]">
                That’s why this site exists. Not as a museum of old gadgets,
                but as a thank-you — to eighteen years of design that cared
                about the details nobody else thought to care about.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ================= DESIGN MACRO ================= */}
      <section className="mx-auto max-w-6xl px-6 py-28">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div className="order-2 lg:order-1">
            <Reveal>
              <h2 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
                Obsessed with
                <br />
                the <span className="text-gradient">details.</span>
              </h2>
            </Reveal>
            <Reveal delay={120}>
              <p className="mt-6 text-lg leading-relaxed text-[#515154]">
                A chamfer polished until it catches the light just so. A magnet
                that snaps with a click engineered to feel right. A display
                calibrated pixel by pixel. From the chrome bezel of 2007 to the
                Ceramic Shield of today, every generation of iPhone is a study
                in sweating the small stuff — because the small stuff is the
                whole experience.
              </p>
            </Reveal>
            <Reveal delay={220}>
              <div className="mt-8 grid grid-cols-3 gap-4 text-center">
                {[
                  ['18', 'years of iPhone'],
                  ['2.3B+', 'iPhones sold'],
                  ['6', 'icons, one story'],
                ].map(([num, label]) => (
                  <div key={label} className="rounded-3xl bg-[#f5f5f7] p-5">
                    <div className="text-3xl font-bold tracking-tight">{num}</div>
                    <div className="mt-1 text-xs font-medium uppercase tracking-wide text-[#86868b]">{label}</div>
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
          <Reveal className="order-1 lg:order-2">
            <div
              className="relative flex min-h-[320px] items-end justify-center overflow-hidden rounded-[2rem] card-shadow-lg"
              style={{ background: `linear-gradient(160deg, #101014, #1d1d24 60%, ${phones[1].accent[1]}55)` }}
            >
              <div className="absolute top-6 left-7 text-6xl font-bold text-white/15">{phones[1].year}</div>
              <div className="w-44 translate-y-10">
                <PhoneArt phone={phones[1]} />
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ================= COMPARISON ================= */}
      <section className="bg-black py-28 text-white">
        <div className="mx-auto max-w-5xl px-6">
          <Reveal className="text-center">
            <h2 className="text-4xl font-bold tracking-tight sm:text-6xl">
              2007 <span className="text-white/30">vs</span> <span className="text-gradient">2025</span>
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-white/60">
              The original iPhone next to iPhone 17. Same idea — a sheet of
              glass, full of possibility — eighteen years apart.
            </p>
          </Reveal>
          <Reveal delay={140}>
            <div className="mt-14 overflow-hidden rounded-[1.75rem] border border-white/10">
              <div className="grid grid-cols-[1fr_1.2fr_1.2fr] bg-white/10 text-sm font-semibold sm:text-base">
                <div className="p-4 sm:p-5" />
                <div className="p-4 sm:p-5">iPhone · 2007</div>
                <div className="p-4 sm:p-5" style={{ color: phones[5].accent[0] }}>iPhone 17 · 2025</div>
              </div>
              {compareRows.map(([label, a, b], i) => (
                <div
                  key={label}
                  className={`grid grid-cols-[1fr_1.2fr_1.2fr] text-sm sm:text-base ${i % 2 ? 'bg-white/[0.03]' : ''}`}
                >
                  <div className="p-4 font-medium text-white/50 sm:p-5">{label}</div>
                  <div className="p-4 text-white/85 sm:p-5">{a}</div>
                  <div className="p-4 text-white sm:p-5">{b}</div>
                </div>
              ))}
            </div>
          </Reveal>
          <Reveal delay={200} className="mt-12 text-center">
            <p className="mx-auto max-w-2xl text-xl leading-relaxed text-white/70">
              “The original iPhone’s entire 16 GB of storage is less than a
              single minute of 4K video shot on iPhone 17. And yet, hold the
              two side by side, and the family resemblance is unmistakable.”
            </p>
          </Reveal>
        </div>
      </section>

      {/* ================= BASE64 TEST ================= */}
      <section className="mx-auto max-w-6xl px-6 py-16 text-center">
        <p className="text-sm font-medium uppercase tracking-wide text-[#86868b]">
          Base64 image test — a 10 × 10 PNG stored as text, rendered by the browser
        </p>
        <img
          src={testPixelSrc}
          alt="Tiny white test square stored as base64 text"
          className="mx-auto mt-6 h-[100px] w-[100px] border border-black/10 bg-white"
          style={{ imageRendering: 'pixelated' }}
        />
      </section>
    </main>
  )
}
