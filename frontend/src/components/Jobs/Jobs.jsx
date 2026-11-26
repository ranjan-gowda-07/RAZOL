import React, { useEffect, useState } from 'react'
import API from '../../services/api.js'
import './Jobs.css'

function formatSalary(job) {
  if (job.salary_min == null && job.salary_max == null) return 'Salary not specified'
  const amount = (value) => Number(value).toLocaleString('en-IN')
  const range = job.salary_min != null && job.salary_max != null
    ? `${amount(job.salary_min)}–${amount(job.salary_max)}`
    : amount(job.salary_min ?? job.salary_max)
  return `${job.salary_currency || 'INR'} ${range} / ${job.salary_period || 'annual'}`
}

function Jobs({ user, onLogin }) {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [applyingTo, setApplyingTo] = useState(null)

  useEffect(() => {
    let active = true
    API.get('/jobs')
      .then(({ data }) => {
        if (!active) return
        if (Array.isArray(data?.jobs)) setJobs(data.jobs)
        else setError('The server returned invalid job listing data. Restart the backend after setup.')
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.error ||
              'Job listings are temporarily unavailable. Check the backend and database connection.',
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const apply = async (job) => {
    setNotice('')
    if (!user) {
      onLogin('Student')
      return
    }
    if (user.role !== 'student') {
      setNotice('Only student accounts can apply for jobs.')
      return
    }
    setApplyingTo(job.id)
    try {
      await API.post(`/jobs/${job.id}/applications`, {})
      setNotice(`Your application for ${job.title} was submitted.`)
    } catch (requestError) {
      setNotice(requestError.response?.data?.error || 'Could not submit your application.')
    } finally {
      setApplyingTo(null)
    }
  }

  return (
    <section className="jobs" id="jobs">
      <div className="jobs-container">
        <div className="section-header">
          <span className="section-tag">Opportunities</span>
          <h2 className="section-title">Latest Job Openings</h2>
          <p className="section-subtitle">
            Explore current openings from recruiters visiting our campus
          </p>
        </div>
        {error && <p className="jobs-message error" role="alert">{error}</p>}
        {notice && <p className="jobs-message" role="status">{notice}</p>}
        {loading ? (
          <p className="jobs-message" role="status">Loading current opportunities…</p>
        ) : jobs.length === 0 && !error ? (
          <p className="jobs-message">There are no open job opportunities right now.</p>
        ) : (
          <div className="jobs-grid">
            {jobs.map((job) => (
              <article className="job-card" key={job.id}>
                <div className="job-card-top">
                  <div className="job-company-badge">{job.company_name?.charAt(0) || 'C'}</div>
                  <span className="job-posted">
                    {job.application_deadline
                      ? `Apply by ${new Date(`${job.application_deadline}T00:00:00`).toLocaleDateString()}`
                      : 'Open for applications'}
                  </span>
                </div>
                <h3 className="job-title">{job.title}</h3>
                <p className="job-company">{job.company_name}</p>
                <p className="job-description">{job.description}</p>
                <div className="job-details">
                  <span className="job-detail">{job.location || 'Location not specified'}</span>
                  <span className="job-detail">{job.employment_type.replace('_', ' ')}</span>
                  <span className="job-detail">{formatSalary(job)}</span>
                </div>
                <button className="btn-apply" type="button" disabled={applyingTo === job.id} onClick={() => apply(job)}>
                  {applyingTo === job.id ? 'Submitting…' : user?.role === 'student' ? 'Apply now' : 'Sign in to apply'}
                </button>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

export default Jobs
