import { useState } from 'react'
import Nav from '../components/Nav'
import Footer from '../components/Footer'
import FaqAccordion from '../components/FaqAccordion'

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const DATES = [20, 21, 22, 23, 24, 25, 26]
const TIME_SLOTS = ['10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00']
const AVAILABLE: Record<number, number[]> = {
  1: [0, 2, 4],
  2: [1, 3, 5],
  3: [0, 1, 2, 4],
  4: [2, 3, 6],
  5: [0, 4, 5, 7],
}

function RequiredBadge() {
  return (
    <span
      style={{
        display: 'inline-block',
        background: '#e53e3e',
        color: '#fff',
        fontSize: '11px',
        fontWeight: 700,
        padding: '1px 6px',
        borderRadius: '3px',
        marginLeft: '8px',
        verticalAlign: 'middle',
      }}
    >
      必須
    </span>
  )
}

function FormField({
  label,
  required,
  type = 'text',
  placeholder,
  isTextarea,
}: {
  label: string
  required?: boolean
  type?: string
  placeholder?: string
  isTextarea?: boolean
}) {
  const inputStyle: React.CSSProperties = {
    width: '100%',
    background: '#1a1a1a',
    border: '1px solid #3c3c3c',
    borderRadius: '6px',
    padding: '12px 14px',
    color: '#fff',
    fontSize: '14px',
    fontFamily: "'Noto Sans JP', sans-serif",
    outline: 'none',
    boxSizing: 'border-box',
  }

  return (
    <div style={{ marginBottom: '20px' }}>
      <label
        style={{
          display: 'block',
          fontFamily: "'Noto Sans JP', sans-serif",
          fontSize: '14px',
          color: '#ccc',
          marginBottom: '8px',
        }}
      >
        {label}
        {required && <RequiredBadge />}
      </label>
      {isTextarea ? (
        <textarea
          placeholder={placeholder}
          rows={5}
          style={{ ...inputStyle, resize: 'vertical' }}
        />
      ) : (
        <input type={type} placeholder={placeholder} style={inputStyle} />
      )}
    </div>
  )
}

function CalendarSection() {
  const [selected, setSelected] = useState<{ day: number; slot: number } | null>(null)

  function isAvailable(dayIdx: number, slotIdx: number) {
    return AVAILABLE[dayIdx]?.includes(slotIdx) ?? false
  }

  return (
    <div
      style={{
        background: '#1a1a1a',
        border: '1px solid #3c3c3c',
        borderRadius: '12px',
        padding: '24px',
      }}
    >
      <div style={{ marginBottom: '16px' }}>
        <span
          style={{
            fontFamily: "'Noto Sans JP', sans-serif",
            fontSize: '16px',
            fontWeight: 700,
            color: '#fff',
          }}
        >
          日程選択
        </span>
        <RequiredBadge />
        <p
          style={{
            fontFamily: "'Noto Sans JP', sans-serif",
            fontSize: '13px',
            color: '#aaa',
            marginTop: '8px',
          }}
        >
          ご都合の良い日時をクリックしてください
        </p>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ padding: '8px 4px', fontSize: '12px', color: '#aaa', textAlign: 'center', width: '60px' }} />
              {DAYS.map((day, i) => (
                <th
                  key={i}
                  style={{
                    padding: '8px 4px',
                    fontSize: '12px',
                    color: '#aaa',
                    textAlign: 'center',
                    fontFamily: "'Roboto Mono', monospace",
                  }}
                >
                  <div>{day}</div>
                  <div style={{ fontSize: '13px', color: '#fff', fontWeight: 400 }}>{DATES[i]}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {TIME_SLOTS.map((time, slotIdx) => (
              <tr key={slotIdx}>
                <td
                  style={{
                    padding: '4px',
                    fontSize: '12px',
                    color: '#aaa',
                    textAlign: 'center',
                    fontFamily: "'Roboto Mono', monospace",
                    whiteSpace: 'nowrap',
                  }}
                >
                  {time}
                </td>
                {DAYS.map((_, dayIdx) => {
                  const avail = isAvailable(dayIdx, slotIdx)
                  const isSel = selected?.day === dayIdx && selected?.slot === slotIdx
                  return (
                    <td key={dayIdx} style={{ padding: '4px', textAlign: 'center' }}>
                      {avail ? (
                        <button
                          type="button"
                          onClick={() => setSelected(isSel ? null : { day: dayIdx, slot: slotIdx })}
                          style={{
                            width: '100%',
                            minWidth: '36px',
                            padding: '6px 4px',
                            borderRadius: '4px',
                            border: 'none',
                            cursor: 'pointer',
                            fontSize: '11px',
                            fontFamily: "'Roboto Mono', monospace",
                            background: isSel
                              ? 'linear-gradient(135deg, #002a72, #00c3ff)'
                              : 'rgba(0, 195, 255, 0.15)',
                            color: isSel ? '#fff' : '#00c3ff',
                            transition: 'all 0.15s ease',
                          }}
                        >
                          ○
                        </button>
                      ) : (
                        <span style={{ color: '#333', fontSize: '11px' }}>—</span>
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div
        style={{
          marginTop: '20px',
          padding: '14px 16px',
          background: '#111',
          borderRadius: '8px',
          border: '1px solid #3c3c3c',
        }}
      >
        <p
          style={{
            fontFamily: "'Noto Sans JP', sans-serif",
            fontSize: '13px',
            color: selected ? '#fff' : '#555',
            marginBottom: '12px',
          }}
        >
          無料体験予定日時:{' '}
          {selected
            ? `2026年4月${DATES[selected.day]}日 ${TIME_SLOTS[selected.slot]}〜${TIME_SLOTS[selected.slot + 1] ?? '18:00'}`
            : '未選択'}
        </p>
        <button
          type="submit"
          style={{
            width: '100%',
            padding: '14px',
            borderRadius: '8px',
            border: 'none',
            cursor: 'pointer',
            fontFamily: "'Noto Sans JP', sans-serif",
            fontSize: '16px',
            fontWeight: 700,
            color: '#fff',
            background: 'linear-gradient(90deg, #002a72, #00c3ff)',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <span style={{ position: 'relative', zIndex: 1 }}>送信する</span>
          <img
            src="/assets/hero/btn-texture.png"
            alt=""
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              opacity: 0.5,
              mixBlendMode: 'overlay',
              pointerEvents: 'none',
            }}
          />
        </button>
      </div>
    </div>
  )
}

function ContactPage() {
  return (
    <div style={{ background: '#111', minHeight: '100vh' }}>
      <Nav />

      {/* Hero Banner */}
      <section
        style={{
          position: 'relative',
          width: '100%',
          height: '240px',
          background: 'linear-gradient(160deg, #111 0%, #1a1a1a 40%, #2a2a2a 70%, #333 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'radial-gradient(ellipse 80% 60% at 60% 80%, #1e3a5f 0%, transparent 70%)',
            opacity: 0.2,
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(135deg, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.3) 100%)',
          }}
        />
        <h1
          style={{
            position: 'relative',
            zIndex: 1,
            fontFamily: "'Noto Sans JP', sans-serif",
            fontSize: '36px',
            fontWeight: 700,
            color: '#fff',
            textAlign: 'center',
          }}
        >
          Hellas 無料体験予約
        </h1>
      </section>

      {/* Breadcrumb */}
      <div
        style={{
          maxWidth: '1200px',
          margin: '0 auto',
          padding: '16px 32px',
        }}
      >
        <p
          style={{
            fontFamily: "'Roboto Mono', monospace",
            fontSize: '13px',
            color: '#aaa',
          }}
        >
          HOME / Contact
        </p>
      </div>

      {/* Form + Calendar */}
      <section style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 32px 80px' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '48px',
            alignItems: 'start',
          }}
        >
          {/* Left: Form */}
          <form onSubmit={e => e.preventDefault()}>
            <FormField label="メールアドレス" required type="email" placeholder="example@company.com" />
            <FormField label="会社名" required placeholder="株式会社〇〇" />
            <FormField label="氏名" placeholder="山田 太郎" />
            <FormField label="電話番号" type="tel" placeholder="090-0000-0000" />
            <FormField label="質問・ご要望等" isTextarea placeholder="ご自由にご記入ください" />
          </form>

          {/* Right: Calendar */}
          <CalendarSection />
        </div>

        {/* Disclaimer */}
        <p
          style={{
            marginTop: '32px',
            fontFamily: "'Noto Sans JP', sans-serif",
            fontSize: '12px',
            color: '#555',
            lineHeight: 1.8,
          }}
        >
          ご入力いただいた個人情報は、無料体験のご予約および弊社サービスに関するご連絡のみに使用いたします。
          第三者への提供はいたしません。詳しくは
          <a
            href="https://crestio.jp/privacy.html"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: '#00c3ff', textDecoration: 'none' }}
          >
            プライバシーポリシー
          </a>
          をご確認ください。
        </p>
      </section>

      {/* FAQ */}
      <FaqAccordion />

      <Footer />
    </div>
  )
}

export default ContactPage
