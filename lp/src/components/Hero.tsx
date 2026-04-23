function Hero() {
  return (
    <section
      id="top"
      className="relative w-full overflow-hidden"
      style={{ minHeight: '1048px', background: '#111' }}
    >

      <div className="flex flex-col items-center pt-20 px-4 md:px-8" style={{ paddingBottom: '40px' }}>

        {/* Main visual */}
        <div
          className="relative rounded-3xl overflow-hidden w-full"
          style={{ maxWidth: '1408px', height: '440px' }}
        >
          {/* Dark ocean background */}
          <div
            className="absolute inset-0 rounded-3xl"
            style={{
              background: 'linear-gradient(180deg, #111 0%, #1a2a3f 55%, #333 100%)',
            }}
          />
          <div
            className="absolute inset-0 rounded-3xl"
            style={{
              background: [
                'radial-gradient(ellipse 120% 60% at 20% 110%, rgba(10, 40, 80, 0.8) 0%, transparent 60%)',
                'radial-gradient(ellipse 80% 50% at 70% 90%, rgba(30, 60, 100, 0.5) 0%, transparent 55%)',
                'radial-gradient(ellipse 60% 40% at 50% 70%, rgba(15, 30, 55, 0.6) 0%, transparent 50%)',
              ].join(', '),
            }}
          />
          {/* Catchcopy */}
          <p
            className="absolute text-white hero-catchcopy"
            style={{
              top: '127px',
              left: '60px',
              right: '60px',
              textAlign: 'left',
              fontFamily: "'Noto Sans JP', sans-serif",
              fontWeight: 400,
              lineHeight: '1.6',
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
            className="w-full object-contain"
          />
        </div>

        {/* Bottom bar — responsive layout */}
        <div className="w-full mt-6 flex items-center justify-between" style={{ maxWidth: '1408px' }}>
          <span style={{ fontFamily: "'Roboto Mono', monospace", fontSize: '13px', color: '#aaa' }}>
            Self-Governing AI Development Team
          </span>
          <div className="flex items-center gap-10">
            <button type="button" className="flex items-center gap-3 text-white hover:opacity-70 transition-opacity">
              <img src="/assets/hero/windows-logo.svg" alt="Windows" className="h-5 w-5 object-contain" />
              <span style={{ fontFamily: 'Helvetica, Arial, sans-serif', fontSize: '18px' }}>Windows</span>
              <span style={{ fontFamily: "'Geist Mono', monospace", fontSize: '12px', color: '#aaa' }}>v1.000.00</span>
            </button>
            <button type="button" className="flex items-center gap-3 text-white hover:opacity-70 transition-opacity">
              <img src="/assets/hero/apple-logo.svg" alt="Mac" className="h-[22px] w-5 object-contain" />
              <span style={{ fontFamily: 'Helvetica, Arial, sans-serif', fontSize: '18px' }}>Mac（beta）</span>
              <span style={{ fontFamily: "'Geist Mono', monospace", fontSize: '12px', color: '#aaa' }}>macOS 13+</span>
            </button>
          </div>
          <img src="/assets/hero/social-icons.svg" alt="Social" className="h-5 object-contain" />
        </div>
      </div>
    </section>
  )
}

export default Hero
