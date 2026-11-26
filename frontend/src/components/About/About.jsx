import React from 'react'
import './About.css'

const features = [
  {
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </svg>
    ),
    title: 'Real-Time Updates',
    desc: 'Get instant notifications about new job postings, interview schedules, and application status changes.'
  },
  {
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    ),
    title: 'Secure & Reliable',
    desc: 'Role-based access control with encrypted credentials ensures your data is safe and only accessible to authorized users.'
  },
  {
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
      </svg>
    ),
    title: 'Smart Eligibility',
    desc: 'Automatic eligibility checks based on CGPA, backlogs, and skill requirements — no manual filtering needed.'
  },
  {
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
      </svg>
    ),
    title: 'Interview Scheduling',
    desc: 'Book interview slots with conflict-free scheduling. No double bookings, guaranteed time management.'
  }
]

function About() {
  return (
    <section className="about" id="about">
      <div className="about-container">
        <div className="about-top">
          <div className="section-header left-align">
            <span className="section-tag">About Us</span>
            <h2 className="section-title">About the Placement Cell</h2>
            <p className="section-subtitle">
              The Training & Placement Cell acts as a bridge between students and the industry.
              We facilitate campus recruitment, career guidance, and skill development programs
              to help students launch successful careers.
            </p>
          </div>
        </div>

        <div className="features-grid">
          {features.map((feature, index) => (
            <div className="feature-card" key={index}>
              <div className="feature-icon">{feature.icon}</div>
              <h3 className="feature-title">{feature.title}</h3>
              <p className="feature-desc">{feature.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export default About
