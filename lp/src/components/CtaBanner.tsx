function CtaBanner() {
  return (
    <div className="w-full bg-white rounded-lg overflow-hidden" style={{ height: '200px' }}>
      <div className="flex flex-col md:flex-row h-full items-stretch">
        {/* Left: MacBook mockup (simplified) — hidden on mobile */}
        <div className="hidden md:block relative flex-shrink-0 w-[280px] overflow-hidden" style={{ minHeight: '200px' }}>
          <img
            src="/assets/common/cta-left-img.png"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-right"
          />
        </div>

        {/* Center: text */}
        <div className="flex-1 flex flex-col items-center justify-center px-6 md:px-8 py-6 md:py-0 gap-1">
          <p className="text-[#111] font-bold" style={{ fontSize: '24px' }}>
            今使っているそのサービス、
          </p>
          <p
            className="font-bold bg-clip-text text-transparent text-center"
            style={{
              fontSize: '32px',
              backgroundImage: 'linear-gradient(90deg, #004884, #6d0034)',
            }}
          >
            自社専用に開発し定額料金なしで使えます。
          </p>
        </div>

        {/* Right: badge + CTA */}
        <div className="flex flex-col items-center justify-center gap-3 py-6 md:py-0 md:pr-10 md:pl-4">
          <p className="text-[#111] font-bold" style={{ fontSize: '16px' }}>
            御社での活用方法がイメージできる
          </p>
          <img src="/assets/common/badge-1min.svg" alt="1分で入力完了" className="h-10" />
          <a
            href="#contact"
            className="relative overflow-hidden rounded-full text-white font-bold whitespace-nowrap inline-flex items-center justify-center px-8 py-3"
            style={{
              fontSize: '32px',
              background: 'linear-gradient(90deg, #002a72, #00c3ff)',
            }}
          >
            <span className="relative z-10" style={{ fontSize: '32px' }}>無料体験の予約はこちら</span>
            <img
              src="/assets/common/cta-btn-texture.png"
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover opacity-50 mix-blend-overlay pointer-events-none"
            />
          </a>
        </div>
      </div>
    </div>
  )
}

export default CtaBanner
