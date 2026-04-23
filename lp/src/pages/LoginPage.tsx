import Nav from '../components/Nav'
import Footer from '../components/Footer'

function LoginPage() {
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
          ログイン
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
          HOME / Login
        </p>
      </div>

      {/* Login Card */}
      <section
        style={{
          maxWidth: '1200px',
          margin: '0 auto',
          padding: '0 32px 80px',
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: '520px',
            background: '#111',
            border: '1px solid #3c3c3c',
            borderRadius: '12px',
            padding: '48px',
          }}
        >
          <h2
            style={{
              fontFamily: "'Noto Sans JP', sans-serif",
              fontSize: '24px',
              fontWeight: 700,
              color: '#fff',
              textAlign: 'center',
              marginBottom: '32px',
            }}
          >
            アカウントにログイン
          </h2>

          <form onSubmit={e => e.preventDefault()}>
            {/* Email field */}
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
                メールアドレス
              </label>
              <input
                type="email"
                placeholder="example@company.com"
                style={{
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
                }}
              />
            </div>

            {/* Password field */}
            <div style={{ marginBottom: '12px' }}>
              <label
                style={{
                  display: 'block',
                  fontFamily: "'Noto Sans JP', sans-serif",
                  fontSize: '14px',
                  color: '#ccc',
                  marginBottom: '8px',
                }}
              >
                パスワード
              </label>
              <input
                type="password"
                placeholder="••••••••"
                style={{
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
                }}
              />
            </div>

            {/* Forgot password */}
            <div style={{ textAlign: 'right', marginBottom: '28px' }}>
              <a
                href="#"
                style={{
                  fontFamily: "'Noto Sans JP', sans-serif",
                  fontSize: '12px',
                  color: '#00c3ff',
                  textDecoration: 'none',
                }}
              >
                パスワードをお忘れですか？
              </a>
            </div>

            {/* Login button */}
            <button
              type="submit"
              style={{
                width: '100%',
                padding: '14px',
                borderRadius: '9999px',
                border: 'none',
                cursor: 'pointer',
                fontFamily: "'Noto Sans JP', sans-serif",
                fontSize: '16px',
                fontWeight: 700,
                color: '#fff',
                background: 'linear-gradient(90deg, #002a72, #00c3ff)',
                marginBottom: '28px',
              }}
            >
              ログイン
            </button>

            {/* Divider */}
            <div
              style={{
                borderTop: '1px solid #3c3c3c',
                marginBottom: '24px',
              }}
            />

            {/* Sign up section */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <span
                style={{
                  fontFamily: "'Noto Sans JP', sans-serif",
                  fontSize: '13px',
                  color: '#aaa',
                }}
              >
                アカウントをお持ちでない方は
              </span>
              <button
                type="button"
                style={{
                  padding: '8px 20px',
                  borderRadius: '9999px',
                  border: 'none',
                  cursor: 'pointer',
                  fontFamily: "'Noto Sans JP', sans-serif",
                  fontSize: '13px',
                  fontWeight: 700,
                  color: '#fff',
                  background: 'linear-gradient(90deg, #002a72, #00c3ff)',
                }}
              >
                新規登録
              </button>
            </div>
          </form>
        </div>
      </section>

      <Footer />
    </div>
  )
}

export default LoginPage
