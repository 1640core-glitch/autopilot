const NAV_LINKS = ['About', 'Future', 'Price', 'FAQ', 'Contact', 'Login']

function FooterCtaButton() {
  return (
    <a
      href="#contact"
      className="relative overflow-hidden rounded-full px-6 py-2.5 text-white font-bold text-sm whitespace-nowrap inline-flex items-center"
      style={{ background: 'linear-gradient(90deg, #002a72, #00c3ff)' }}
    >
      <span className="relative z-10">無料体験の予約はこちら</span>
      <img
        src="/assets/hero/btn-texture.png"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover opacity-50 mix-blend-overlay pointer-events-none"
      />
    </a>
  )
}

function Footer() {
  return (
    <footer>
      {/* Large Hellas logo */}
      <div className="bg-[#111] px-8 pt-12 pb-8">
        <img
          src="/assets/contact/footer-logo.svg"
          alt="Hellas"
          className="w-full object-contain"
        />
      </div>

      {/* Nav bar */}
      <div className="bg-[#0c0c0c] px-4 md:px-8 py-4 flex flex-col md:flex-row items-start md:items-center gap-4 md:justify-between">
        <a href="/" className="flex-shrink-0">
          <img src="/assets/contact/footer-nav-logo.svg" alt="Hellas" className="h-8 object-contain" />
        </a>
        <div className="flex flex-col md:flex-row items-start md:items-center gap-4 md:gap-8 w-full md:w-auto">
          <div className="flex flex-wrap items-center gap-4 md:gap-6">
            {NAV_LINKS.map(link => (
              <a
                key={link}
                href={`#${link.toLowerCase()}`}
                className="text-white hover:opacity-70 transition-opacity"
                style={{ fontFamily: "'Roboto Mono', monospace", fontSize: '18px' }}
              >
                {link}
              </a>
            ))}
          </div>
          <FooterCtaButton />
        </div>
      </div>

      {/* Bottom: copyright + legal links */}
      <div
        className="bg-[#0c0c0c] px-4 md:px-8 py-3 flex flex-col md:flex-row items-start md:items-center gap-3 md:gap-0 md:justify-between"
        style={{ borderTop: '1px solid #1a1a1a' }}
      >
        <p style={{ fontSize: '13px', color: '#aaa' }}>&copy; 2026 株式会社Crestio</p>
        <div className="flex flex-wrap items-center gap-4 md:gap-6">
          <a
            href="https://crestio.jp/privacy.html"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-white transition-colors"
            style={{ fontSize: '13px', color: '#aaa' }}
          >
            プライバシーポリシー
          </a>
          <a
            href="/terms"
            className="hover:text-white transition-colors"
            style={{ fontSize: '13px', color: '#aaa' }}
          >
            利用規約
          </a>
          <a
            href="https://crestio.jp/tokushoho.html"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-white transition-colors"
            style={{ fontSize: '13px', color: '#aaa' }}
          >
            特定商取引法に基づく表記
          </a>
        </div>
      </div>
    </footer>
  )
}

export default Footer
