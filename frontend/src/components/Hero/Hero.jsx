import React from 'react'
import './Hero.css'

function Hero({ onLogin, user, onDashboard }) {
  return (
    <section className="hero" id="home">
      <div className="hero-bg-shapes">
        <div className="shape shape-1"></div>
        <div className="shape shape-2"></div>
        <div className="shape shape-3"></div>
      </div>

      <div className="hero-container">
        <div className="hero-content">
          <div className="hero-badge">
            <span className="badge-dot"></span>
            Placement Season 2026-27 is Live
          </div>
          <h1 className="hero-title">
            Your Career,<br />
            <span className="highlight">Our Commitment</span>
          </h1>
          <p className="hero-subtitle">
            Bridging the gap between talented students and leading companies.
            Register today and take the first step towards your dream career.
          </p>
          <div className="hero-buttons">
            <button className="btn-primary" onClick={() => user?.role === 'student' ? onDashboard() : onLogin('Student')}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
              {user?.role === 'student' ? 'Student Dashboard' : 'Student Login'}
            </button>
            <button className="btn-secondary" onClick={() => user?.role === 'recruiter' ? onDashboard() : onLogin('Recruiter')}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
                <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
              </svg>
              {user?.role === 'recruiter' ? 'Recruiter Dashboard' : 'Recruiter Login'}
            </button>
          </div>
          <div className="hero-trust">
            <div className="trust-avatars">
              <div className="avatar" style={{ background: '#3b82f6' }}>R</div>
              <div className="avatar" style={{ background: '#10b981' }}>A</div>
              <div className="avatar" style={{ background: '#f59e0b' }}>S</div>
              <div className="avatar" style={{ background: '#8b5cf6' }}>M</div>
            </div>
            <span>500+ students placed this year</span>
          </div>
        </div>

        <div className="hero-visual">
          <div className="hero-card card-main">
            <div className="card-header">
              <div className="card-icon blue">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 20h9" /><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                </svg>
              </div>
              <span className="card-label">New Application</span>
            </div>
            <h3>Software Engineer</h3>
            <p>Google India Pvt. Ltd.</p>
            <div className="card-tags">
              <span className="tag">Full Time</span>
              <span className="tag">₹18 LPA</span>
              <span className="tag">Bangalore</span>
            </div>
            <div className="card-progress">
              <div className="progress-bar" style={{ width: '75%' }}></div>
            </div>
            <span className="progress-label">75% profile match</span>
          </div>

          <div className="hero-card card-floating card-status">
            <div className="status-dot green"></div>
            <span>Interview Scheduled — 2:00 PM</span>
          </div>

          <div className="hero-card card-floating card-offer">
            <span className="offer-emoji">🎉</span>
            <span>Offer Received!</span>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Hero
