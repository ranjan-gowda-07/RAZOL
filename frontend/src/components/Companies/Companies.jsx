import React, { useEffect, useState } from 'react'
import API from '../../services/api.js'
import './Companies.css'

function Companies() {
  const [companies, setCompanies] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    API.get('/companies')
      .then(({ data }) => {
        if (Array.isArray(data?.companies)) setCompanies(data.companies)
        else setError('The server returned invalid company data. Restart the backend after setup.')
      })
      .catch(() => setError('Company information is temporarily unavailable.'))
      .finally(() => setLoading(false))
  }, [])

  return (
    <section className="companies" id="companies">
      <div className="companies-container">
        <div className="section-header">
          <span className="section-tag">Our Recruiters</span>
          <h2 className="section-title">Top Recruiting Companies</h2>
          <p className="section-subtitle">
            Industry leaders who trust our campus talent year after year
          </p>
        </div>
        {error && <p className="section-subtitle" role="alert">{error}</p>}
        {loading ? (
          <p className="section-subtitle" role="status">Loading recruiting partners…</p>
        ) : !error && companies.length === 0 ? (
          <p className="section-subtitle">Verified recruiting partners will appear here.</p>
        ) : (
        <div className="companies-grid">
          {companies.map((company) => (
            <div className="company-card" key={company.id}>
              <div
                className="company-logo"
                style={{ background: 'var(--blue-bg)', color: 'var(--blue)' }}
              >
                {company.name.charAt(0).toUpperCase()}
              </div>
              <span className="company-name">{company.name}</span>
            </div>
          ))}
        </div>
        )}
      </div>
    </section>
  )
}

export default Companies
