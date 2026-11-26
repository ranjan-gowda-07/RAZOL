import React, { useState } from 'react'
import './Navbar.css'

function Navbar({ onLogin, user, onLogout, onDashboard }) {
  const [menuOpen, setMenuOpen] = useState(false)

  const toggleMenu = () => setMenuOpen(!menuOpen)

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <div className="navbar-brand">
          <div className="brand-icon">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
              <path d="M6 12v5c0 2 4 3 6 3s6-1 6-3v-5" />
            </svg>
          </div>
          <div className="brand-text">
            <span className="brand-name">PlaceConnect</span>
            <span className="brand-sub">Campus Recruitment Cell</span>
          </div>
        </div>

        <button
          className="menu-toggle"
          onClick={toggleMenu}
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
        >
          <span className={`hamburger ${menuOpen ? 'open' : ''}`}></span>
        </button>

        <ul className={`navbar-links ${menuOpen ? 'active' : ''}`} id="primary-navigation">
          <li><a href="#home" onClick={() => setMenuOpen(false)}>Home</a></li>
          <li><a href="#about" onClick={() => setMenuOpen(false)}>About</a></li>
          <li><a href="#companies" onClick={() => setMenuOpen(false)}>Companies</a></li>
          <li><a href="#jobs" onClick={() => setMenuOpen(false)}>Jobs</a></li>
          <li><a href="#contact" onClick={() => setMenuOpen(false)}>Contact</a></li>
          <li className="mobile-auth-links">
            {user ? (
              <>
                <button className="btn-login student" onClick={() => { setMenuOpen(false); onDashboard() }}>Dashboard</button>
                <button className="btn-login recruiter" onClick={() => { setMenuOpen(false); onLogout() }}>Log out</button>
              </>
            ) : (
              <>
                <button className="btn-login student" onClick={() => { setMenuOpen(false); onLogin('Student') }}>Student Login</button>
                <button className="btn-login recruiter" onClick={() => { setMenuOpen(false); onLogin('Recruiter') }}>Recruiter Login</button>
                <button className="btn-login admin" onClick={() => { setMenuOpen(false); onLogin('Admin') }}>Admin Login</button>
              </>
            )}
          </li>
        </ul>

        <div className="navbar-actions">
          {user ? (
            <>
              <button className="btn-login student" onClick={onDashboard}>Dashboard</button>
              <button className="btn-login recruiter" onClick={onLogout}>Log out</button>
            </>
          ) : (
            <>
              <button className="btn-login student" onClick={() => onLogin('Student')}>Student Login</button>
              <button className="btn-login recruiter" onClick={() => onLogin('Recruiter')}>Recruiter Login</button>
              <button className="btn-login admin" onClick={() => onLogin('Admin')}>Admin Login</button>
            </>
          )}
        </div>
      </div>
    </nav>
  )
}

export default Navbar
