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
            <Link to="/service">SERVICE</Link>
            <Link to="/case">CASE</Link>
            <Link to="/about">ABOUT</Link>
            <Link to="/contact">CONTACT</Link>
          </nav>
        </div>
        <p className="footer-copyright">
          &copy; {new Date().getFullYear()} NEW CHAIN LAB. All rights reserved.
        </p>
      </div>
    </footer>
  )
}
