import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-top">
          <div className="footer-brand">
            <Link to="/" className="footer-logo">
              NEW CHAIN LAB
            </Link>
            <p className="footer-description">
              Web3・ブロックチェーン技術の活用事例を集めたアイデアサイト
            </p>
          </div>
          <nav className="footer-nav">
            <Link to="/about">Earlyworksについて</Link>
            <Link to="/case">事例一覧</Link>
            <Link to="/contact">お問い合わせ</Link>
            <Link to="/registration">会員登録</Link>
            <Link to="/privacy-policy">プライバシーポリシー</Link>
            <Link to="/security-policy">セキュリティポリシー</Link>
          </nav>
        </div>
        <div className="footer-bottom">
          <div className="footer-powered-by">
            Powered by{' '}
            <a href="https://e-arly.works/ja" target="_blank" rel="noopener noreferrer">
              Earlyworks
            </a>
          </div>
          <p className="footer-copyright">
            &copy; 2025 Earlyworks Co., Ltd.
          </p>
        </div>
      </div>
    </footer>
  )
}
