import Nav from './Nav'

function Hero() {
  return (
    <section
      id="top"
      className="relative w-full overflow-hidden"
      style={{ minHeight: '1048px', background: '#111' }}
    >
      <Nav />

      <div className="flex flex-col items-center pt-20 px-8" style={{ paddingBottom: '40px' }}>

        {/* Main visual */}
        <div
          className="relative rounded-3xl overflow-hidden flex-shrink-0"
          style={{ width: '1408px', maxWidth: '100%', height: '440px' }}
        >
          {/* Placeholder background: dark gradient simulating sea/waves */}
          <div
            className="absolute inset-0"
            style={{ background: 'linear-gradient(160deg, #111 0%, #1a1a1a 40%, #2a2a2a 70%, #333 100%)' }}
          />
          {/* Wave-like accent overlay */}
          <div
            className="absolute inset-0 opacity-20"
            style={{
              background: 'radial-gradient(ellipse 80% 60% at 60% 80%, #1e3a5f 0%, transparent 70%)',
            }}
          />
          {/* Black gradient overlay from left/top */}
          <div
            className="absolute inset-0"
            style={{
              background: 'linear-gradient(135deg, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.4) 50%, rgba(0,0,0,0.1) 100%)',
            }}
          />
          {/* Catchcopy */}
          <p
            className="absolute top-8 left-8 text-white leading-tight"
            style={{
              fontFamily: "'Noto Sans JP', sans-serif",
              fontSize: '40px',
              fontWeight: 400,
            }}
          >
            地獄を減らせ、創造を増やせ。
          </p>
        </div>

        {/* Large Hellas logo */}
        <div className="w-[96%] mt-6 flex justify-center">
          <img
            src="/assets/hero/logo-large.svg"
            alt="Hellas"
            className="w-full"
          />
        </div>

        {/* Bottom bar */}
        <div
          className="w-full mt-6 flex items-center justify-between"
          style={{ maxWidth: '1408px' }}
        >
          {/* Left: tagline */}
          <span
            style={{
              fontFamily: "'Roboto Mono', monospace",
              fontSize: '13px',
              color: '#aaa',
            }}
          >
            Self-Governing AI Development Team
          </span>

          {/* Center: download buttons */}
          <div className="flex items-center gap-6">
            <button
              type="button"
              className="flex items-center gap-3 text-white hover:opacity-70 transition-opacity"
            >
              <img src="/assets/hero/windows-logo.png" alt="Windows" className="h-5 w-5 object-contain" />
              <span style={{ fontFamily: 'Helvetica, Arial, sans-serif', fontSize: '18px' }}>
                Windows
              </span>
              <span style={{ fontFamily: "'Geist Mono', monospace", fontSize: '12px', color: '#aaa' }}>
                v1.000.00
              </span>
            </button>
            <button
              type="button"
              className="flex items-center gap-3 text-white hover:opacity-70 transition-opacity"
            >
              <img src="/assets/hero/apple-logo.svg" alt="Mac" className="h-5 w-5 object-contain" />
              <span style={{ fontFamily: 'Helvetica, Arial, sans-serif', fontSize: '18px' }}>
                Mac <span style={{ color: '#aaa' }}>(beta)</span>
              </span>
              <span style={{ fontFamily: "'Geist Mono', monospace", fontSize: '12px', color: '#aaa' }}>
                macOS 13+
              </span>
            </button>
          </div>

          {/* Right: social icons */}
          <img
            src="/assets/hero/social-icons.svg"
            alt="Social"
            className="h-5 object-contain"
          />
        </div>
      </div>
    </section>
  )
}

export default Hero
