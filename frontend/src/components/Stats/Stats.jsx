import React, { useEffect, useState } from 'react'
import API from '../../services/api.js'
import './Stats.css'

const statIcons = [
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
    label: 'Students Registered',
    color: '#3b82f6'
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
        <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
      </svg>
    ),
    label: 'Verified Companies',
    color: '#10b981'
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
        <polyline points="22 4 12 14.01 9 11.01" />
      </svg>
    ),
    label: 'Offers Made',
    color: '#8b5cf6'
  },
  {
    icon: (
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="12" y1="1" x2="12" y2="23" />
        <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
      </svg>
    ),
    label: 'Open Opportunities',
    color: '#f59e0b'
  }
]

function Stats() {
  const [statistics, setStatistics] = useState(null)
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    API.get('/stats')
      .then(({ data }) => {
        if (data?.statistics && typeof data.statistics === 'object') setStatistics(data.statistics)
        else setUnavailable(true)
      })
      .catch(() => {
        setStatistics(null)
        setUnavailable(true)
      })
  }, [])

  const values = statistics
    ? [
        Number(statistics.registered_students).toLocaleString('en-IN'),
        Number(statistics.verified_companies).toLocaleString('en-IN'),
        Number(statistics.offers_made).toLocaleString('en-IN'),
        Number(statistics.open_jobs).toLocaleString('en-IN'),
      ]
    : ['—', '—', '—', '—']

  return (
    <section className="stats">
      <div className="stats-container">
        {statIcons.map((stat, index) => (
          <div className="stat-card" key={index}>
            <div className="stat-icon" style={{ background: `${stat.color}15`, color: stat.color }}>
              {stat.icon}
            </div>
            <h3 className="stat-value">{values[index]}</h3>
            <p className="stat-label">{stat.label}</p>
          </div>
        ))}
      </div>
      {unavailable && <p className="stats-error" role="status">Live placement statistics are unavailable.</p>}
    </section>
  )
}

export default Stats
