import React from 'react'
import './Footer.css'

function Footer({ onLogin }) {
  return (
    <footer className="footer" id="contact">
      <div className="footer-container">
        <div className="footer-grid">
          <div className="footer-brand">
            <div className="footer-logo">
              <div className="brand-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                  <path d="M6 12v5c0 2 4 3 6 3s6-1 6-3v-5" />
                </svg>
              </div>
              <div>
                <span className="brand-name">PlaceConnect</span>
                <span className="brand-sub">Campus Recruitment Cell</span>
              </div>
            </div>
            <p className="footer-desc">
              Empowering students to connect with top companies through a
              streamlined, transparent, and efficient placement process.
            </p>
          </div>

          <div className="footer-links-group">
            <h4>Quick Links</h4>
            <ul>
              <li><a href="#home">Home</a></li>
              <li><a href="#about">About Us</a></li>
              <li><a href="#companies">Companies</a></li>
              <li><a href="#jobs">Job Openings</a></li>
            </ul>
          </div>

          <div className="footer-links-group">
            <h4>For Students</h4>
            <ul>
              <li><a href="#contact" onClick={(event) => { event.preventDefault(); onLogin('Student') }}>Register</a></li>
              <li><a href="#contact" onClick={(event) => { event.preventDefault(); onLogin('Student') }}>Login</a></li>
              <li><a href="#about">Placement Policy</a></li>
              <li><a href="#contact">FAQs</a></li>
            </ul>
          </div>

          <div className="footer-links-group">
            <h4>Contact Us</h4>
            <ul className="contact-list">
              <li>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                Training & Placement Cell,<br />
                University Campus, India
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                  <polyline points="22,6 12,13 2,6" />
                </svg>
                placement@university.ac.in
              </li>
              <li>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
                +91 98765 43210
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p>&copy; 2026 PlaceConnect — Online Placement & Campus Recruitment Cell. All rights reserved.</p>
          <div className="footer-bottom-links">
            <a href="#contact">Privacy Policy</a>
            <a href="#contact">Terms of Service</a>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer
