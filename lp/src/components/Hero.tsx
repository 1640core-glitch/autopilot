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
          {/* Video background */}
          <video
            autoPlay
            loop
            playsInline
            muted
            className="absolute inset-0 w-full h-full object-cover rounded-3xl"
            style={{ maxWidth: 'none' }}
          >
            <source src="/_videos/v1/efbe60e715bd2276f4efb645badb311ef47bbed1" />
          </video>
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
            className="w-full"
          />
        </div>

        {/* Bottom bar — responsive layout */}
        <div className="w-full mt-6 flex flex-col md:flex-row items-center md:justify-between gap-4 md:gap-0" style={{ maxWidth: '1408px' }}>
          <span className="hidden md:block" style={{ fontFamily: "'Roboto Mono', monospace", fontSize: '13px', color: '#aaa' }}>
            Self-Governing AI Development Team
          </span>
          <div className="flex items-center gap-6 md:gap-10">
            <button type="button" className="flex items-center gap-3 text-white hover:opacity-70 transition-opacity">
              <img src="/assets/hero/windows-logo.png" alt="Windows" className="h-5 w-5 object-contain" />
              <span style={{ fontFamily: 'Helvetica, Arial, sans-serif', fontSize: '18px' }}>Windows</span>
              <span style={{ fontFamily: "'Geist Mono', monospace", fontSize: '12px', color: '#aaa' }}>v1.000.00</span>
            </button>
            <button type="button" className="flex items-center gap-3 text-white hover:opacity-70 transition-opacity">
              <img src="/assets/hero/apple-logo.svg" alt="Mac" className="h-[22px] w-5 object-contain" />
              <span style={{ fontFamily: 'Helvetica, Arial, sans-serif', fontSize: '18px' }}>Mac（beta）</span>
              <span style={{ fontFamily: "'Geist Mono', monospace", fontSize: '12px', color: '#aaa' }}>macOS 13+</span>
            </button>
          </div>
          <img src="/assets/hero/social-icons.svg" alt="Social" className="hidden md:block h-5 object-contain" />
        </div>
      </div>
    </section>
  )
}

export default Hero
