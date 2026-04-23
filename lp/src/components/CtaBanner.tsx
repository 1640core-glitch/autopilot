function CtaBanner() {
  return (
    <div
      className="relative w-full rounded-lg overflow-hidden bg-white"
      style={{ height: '200px' }}
    >
      {/* Left: background image */}
      <img
        src="/assets/common/cta-left-img.png"
        alt=""
        aria-hidden="true"
        className="absolute object-cover"
        style={{ left: 0, top: 0, width: '292px', height: '200px' }}
      />

      {/* Center: text */}
      <div
        className="absolute flex flex-col justify-center"
        style={{ left: '292px', top: 0, bottom: 0, width: '450px', gap: '4px' }}
      >
        <p
          style={{
            fontFamily: "'Noto Sans JP', sans-serif",
            fontWeight: 700,
            fontSize: '24px',
            color: '#111',
            margin: 0,
          }}
        >
          今使っているそのサービス、
        </p>
        <p
          className="bg-clip-text text-transparent"
          style={{
            fontFamily: "'Noto Sans JP', sans-serif",
            fontWeight: 700,
            fontSize: '32px',
            backgroundImage: 'linear-gradient(90deg, #004884, #6d0034)',
            lineHeight: 1.3,
            margin: 0,
          }}
        >
          自社専用に開発し
          <br />
          定額料金なしで使えます。
        </p>
      </div>

      {/* Right: badge row + CTA button */}
      <div
        className="absolute flex flex-col items-center justify-center"
        style={{ right: '24px', top: 0, bottom: 0, gap: '12px' }}
      >
        <div className="flex items-center gap-3">
          <p
            style={{
              fontFamily: "'Noto Sans JP', sans-serif",
              fontWeight: 700,
              fontSize: '16px',
              color: '#111',
              margin: 0,
            }}
          >
            御社での活用方法がイメージできる
          </p>
          <img
            src="/assets/common/badge-1min.svg"
            alt="1分で入力完了"
            className="object-contain"
            style={{ width: '138px', height: '57px', flexShrink: 0 }}
          />
        </div>
        <a
          href="#contact"
          className="relative overflow-hidden rounded-full text-white font-bold inline-flex items-center justify-center"
          style={{
            width: '448px',
            height: '81px',
            fontSize: '32px',
            background: 'linear-gradient(90deg, #002a72, #00c3ff)',
          }}
        >
          <span className="relative z-10">無料体験の予約はこちら</span>
          <img
            src="/assets/common/cta-btn-texture.png"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-50 mix-blend-overlay pointer-events-none"
          />
        </a>
      </div>
    </div>
  )
}

export default CtaBanner
