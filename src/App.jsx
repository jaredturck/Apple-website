import { useCallback, useEffect, useState } from 'react'
import Home from './pages/Home'
import PhonePage from './pages/PhonePage'
import { phones } from './data/phones'

function parseHash() {
  const h = window.location.hash.replace(/^#/, '')
  const match = h.match(/^\/phone\/(.+)$/)
  if (match) return { view: 'phone', id: match[1] }
  return { view: 'home' }
}

export default function App() {
  const [route, setRoute] = useState(parseHash)

  useEffect(() => {
    const onChange = () => setRoute(parseHash())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  const goHome = useCallback(() => {
    window.location.hash = '/'
  }, [])
  const openPhone = useCallback((id) => {
    window.location.hash = `/phone/${id}`
  }, [])

  const onPhonePage = route.view === 'phone'

  return (
    <div className="min-h-screen">
      {/* ---------- nav ---------- */}
      <header
        className={`fixed inset-x-0 top-0 z-50 ${onPhonePage ? 'glass-dark text-white' : 'glass'}`}
      >
        <nav className="mx-auto flex h-12 max-w-6xl items-center justify-between px-6 text-[13px]">
          <button onClick={goHome} className="text-[15px] font-semibold tracking-tight">
             iPhone <span className="font-normal opacity-60">Legacy</span>
          </button>
          <div className="hidden items-center gap-7 sm:flex">
            {phones.map((p) => (
              <button
                key={p.id}
                onClick={() => openPhone(p.id)}
                className={`transition hover:opacity-60 ${route.id === p.id ? 'font-semibold' : 'opacity-80'}`}
              >
                {p.name.replace('iPhone ', '')}
              </button>
            ))}
          </div>
          <button
            onClick={goHome}
            className="rounded-full bg-[#2997ff] px-3.5 py-1 text-white transition hover:bg-[#2f9dff]"
          >
            Carousel
          </button>
        </nav>
      </header>

      {onPhonePage ? (
        <PhonePage id={route.id} onOpenPhone={openPhone} onHome={goHome} />
      ) : (
        <Home onOpenPhone={openPhone} />
      )}

      {/* ---------- footer ---------- */}
      <footer className="border-t border-black/[0.08] bg-[#f5f5f7]">
        <div className="mx-auto max-w-6xl px-6 py-12 text-[13px] leading-relaxed text-[#86868b]">
          <p className="text-base font-semibold text-[#1d1d1f]"> iPhone Legacy — a fan-made love letter.</p>
          <p className="mt-3 max-w-2xl">
            This is an unofficial tribute site, built for the love of design. It is not
            affiliated with or endorsed by Apple Inc. iPhone, Retina, Face ID, Touch ID,
            FaceTime, MagSafe and Apple are trademarks of Apple Inc. The 3D models are
            original, procedurally generated interpretations — no Apple assets are used.
            Historical details are believed accurate at the time of writing.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-black/[0.08] pt-6">
            <p>Made with ♥ by Jared, with a little help from Moose.</p>
            <button onClick={goHome} className="font-medium text-[#0066cc] hover:underline">
              Back to the beginning ↑
            </button>
          </div>
        </div>
      </footer>
    </div>
  )
}
