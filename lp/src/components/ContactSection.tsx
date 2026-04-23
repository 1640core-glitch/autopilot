const CONTACT_CARDS = [
  {
    href: '#contact',
    image: '/assets/contact/contact-bg.png',
    gradient: 'linear-gradient(135deg, #004884, #00E5FF)',
    gradientOpacity: 1,
    title: 'お問い合わせ',
    subtitle: '法人個人問わず、お気軽にお問い合わせください。',
    height: 290,
  },
  {
    href: '#trial',
    image: '/assets/contact/blue-texture.png',
    gradient: 'linear-gradient(135deg, #002a72, #00c3ff)',
    gradientOpacity: 0.8,
    title: '無料体験はこちら',
    subtitle: '御社の課題に合わせて、実際にHellasをご体験いただけます',
    height: 290,
  },
]

const BOTTOM_CARDS = [
  { href: '#faq', label: 'よくあるご質問', height: 125 },
  { href: '#guide', label: 'クイックスタートガイド', height: 124 },
]

function ImageCard({
  href,
  image,
  gradient,
  gradientOpacity,
  title,
  subtitle,
  height,
}: {
  href: string
  image: string
  gradient: string
  gradientOpacity: number
  title: string
  subtitle: string
  height: number
}) {
  return (
    <a
      href={href}
      className="relative overflow-hidden rounded-xl block w-full"
      style={{ height: `${height}px` }}
    >
      <img
        src={image}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover"
      />
      <div
        className="absolute inset-0"
        style={{ background: gradient, mixBlendMode: 'hard-light', opacity: gradientOpacity }}
      />
      <div className="relative z-10 flex flex-col justify-end h-full px-8 md:px-10 py-8">
        <h3 style={{ fontSize: '40px', fontWeight: 'bold', color: '#fff', lineHeight: 1.2, fontFamily: "'Noto Sans JP', sans-serif" }}>
          {title}
        </h3>
        <p style={{ fontSize: '16px', fontWeight: 'bold', color: '#fff', marginTop: '8px', fontFamily: "'Noto Sans JP', sans-serif" }}>
          {subtitle}
        </p>
      </div>
    </a>
  )
}

function BorderCard({
  href,
  label,
  height,
}: {
  href: string
  label: string
  height: number
}) {
  return (
    <a
      href={href}
      className="flex items-center px-8 md:px-10 rounded-xl w-full"
      style={{
        height: `${height}px`,
        border: '1px solid #3c3c3c',
        fontSize: '19px',
        color: '#fff',
      }}
    >
      {label}
    </a>
  )
}

function ContactSection() {
  return (
    <>
      <section id="contact" style={{ background: '#111', padding: '80px 0' }}>
        <div
          className="mx-auto px-4 md:px-0"
          style={{ maxWidth: '1308px', width: '100%' }}
        >
          <div className="grid grid-cols-1 md:grid-cols-2" style={{ gap: '40px' }}>
            {CONTACT_CARDS.map((card) => (
              <ImageCard key={card.href} {...card} />
            ))}
            {BOTTOM_CARDS.map((card) => (
              <BorderCard key={card.href} {...card} />
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

export default ContactSection
