// A pretty CSS rendering of each phone (front view), used on cards and detail pages.
export default function PhoneArt({ phone, className = '' }) {
  const m = phone.model3d
  const aspect = m.width / m.height
  const radiusPct = Math.min(18, (m.radius / m.width) * 100)
  const full = m.screenStyle === 'full'

  return (
    <div
      className={`relative mx-auto ${className}`}
      style={{ aspectRatio: `${aspect}`, width: '100%' }}
      aria-hidden="true"
    >
      {/* body */}
      <div
        className="absolute inset-0"
        style={{
          borderRadius: `${radiusPct}% / ${radiusPct * aspect}%`,
          background: `linear-gradient(135deg, ${m.frame}, ${m.body} 55%, ${m.body})`,
          boxShadow: '0 30px 60px rgba(0,0,0,0.35), inset 0 0 0 1px rgba(255,255,255,0.25)',
        }}
      />
      {/* front glass */}
      <div
        className="absolute bg-black"
        style={{
          inset: '1.2%',
          borderRadius: `${radiusPct * 0.92}% / ${radiusPct * aspect * 0.92}%`,
        }}
      />
      {/* screen */}
      <div
        className="absolute overflow-hidden"
        style={{
          left: full ? '4%' : '9%',
          right: full ? '4%' : '9%',
          top: full ? '1.8%' : '13.5%',
          bottom: full ? '1.8%' : '13.5%',
          borderRadius: full ? `${radiusPct * 0.8}% / ${radiusPct * aspect * 0.8}%` : '2px',
          background: `linear-gradient(150deg, ${m.wallpaper[0]}, ${m.wallpaper[1]})`,
        }}
      >
        {/* wallpaper glow blobs */}
        <div className="absolute rounded-full bg-white/25 blur-xl" style={{ width: '70%', height: '34%', top: '8%', left: '-12%' }} />
        <div className="absolute rounded-full bg-white/15 blur-lg" style={{ width: '55%', height: '26%', bottom: '14%', right: '-10%' }} />
        {/* mini icon grid */}
        <div
          className="absolute grid grid-cols-4"
          style={{ left: '9%', right: '9%', top: full ? '13%' : '10%', gap: '9% 8%' }}
        >
          {['#5ac8fa', '#4cd964', '#ffcc00', '#ff9500', '#ff3b30', '#5856d6', '#ff2d55', '#af52de', '#30b0c7', '#a2845e', '#007aff', '#34c759'].map(
            (c, i) => (
              <div key={i} style={{ aspectRatio: '1', borderRadius: '24%', background: `linear-gradient(140deg, ${c}, ${c}cc)` }} />
            )
          )}
        </div>
        {/* notch / island */}
        {m.notch === 'notch' && (
          <div className="absolute bg-black" style={{ top: 0, left: '26%', right: '26%', height: '3.4%', borderRadius: '0 0 999px 999px' }} />
        )}
        {m.notch === 'island' && (
          <div className="absolute bg-black rounded-full" style={{ top: '2.6%', left: '33%', right: '33%', height: '2.8%' }} />
        )}
      </div>
      {/* home button */}
      {m.homeButton && (
        <div
          className="absolute left-1/2 -translate-x-1/2 rounded-full"
          style={{
            bottom: '3.2%',
            width: '17%',
            aspectRatio: '1',
            background: 'radial-gradient(circle at 35% 30%, #2c2c2e, #000)',
            boxShadow: m.touchIdRing
              ? '0 0 0 2px rgba(216,198,144,0.9), inset 0 0 4px rgba(255,255,255,0.25)'
              : 'inset 0 0 4px rgba(255,255,255,0.2)',
          }}
        />
      )}
    </div>
  )
}
