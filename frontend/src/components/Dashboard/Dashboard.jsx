import React, { useEffect, useState } from 'react'
import API from '../../services/api.js'
import './Dashboard.css'

const applicationStatuses = [
  'screening',
  'shortlisted',
  'interview_scheduled',
  'offered',
  'accepted',
  'rejected',
  'withdrawn',
]
const jobStatuses = ['draft', 'open', 'closed', 'cancelled']
const emptyJob = {
  title: '',
  description: '',
  location: '',
  employment_type: 'full_time',
  work_mode: 'onsite',
  salary_min: '',
  salary_max: '',
  salary_currency: 'INR',
  salary_period: 'annual',
  minimum_gpa: '',
  minimum_gpa_scale: '',
  graduation_year_min: '',
  graduation_year_max: '',
  application_deadline: '',
}

function displayStatus(status) {
  return (status || '').replaceAll('_', ' ')
}

function Dashboard({ user, onLogout, onHome }) {
  const [section, setSection] = useState('Overview')
  const [data, setData] = useState({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [jobForm, setJobForm] = useState(emptyJob)
  const [editingJob, setEditingJob] = useState(null)
  const [offerInputs, setOfferInputs] = useState({})

  const tabs = user.role === 'student'
    ? ['Overview', 'Available jobs', 'Applications', 'Profile']
    : user.role === 'recruiter'
      ? ['Overview', 'Jobs', 'Applications', 'Company profile']
      : ['Overview', 'Students', 'Recruiters', 'Companies', 'Jobs', 'Applications']

  const reload = async () => {
    setError('')
    setLoading(true)
    try {
      let nextData
      if (user.role === 'student') {
        const [profile, jobs, applications] = await Promise.all([
          API.get('/students/profile'),
          API.get('/jobs'),
          API.get('/students/applications'),
        ])
        nextData = {
          profile: profile.data.profile,
          jobs: jobs.data.jobs,
          applications: applications.data.applications,
        }
      } else if (user.role === 'recruiter') {
        const [profile, jobs, applications] = await Promise.all([
          API.get('/recruiters/profile'),
          API.get('/recruiters/jobs'),
          API.get('/recruiters/applications'),
        ])
        nextData = {
          profile: profile.data.profile,
          jobs: jobs.data.jobs,
          applications: applications.data.applications,
        }
      } else {
        const [dashboard, students, recruiters, companies, jobs, applications] = await Promise.all([
          API.get('/admin/dashboard'),
          API.get('/admin/students'),
          API.get('/admin/recruiters'),
          API.get('/admin/companies'),
          API.get('/admin/jobs'),
          API.get('/admin/applications'),
        ])
        nextData = {
          statistics: dashboard.data.statistics,
          students: students.data.students,
          recruiters: recruiters.data.recruiters,
          companies: companies.data.companies,
          jobs: jobs.data.jobs,
          applications: applications.data.applications,
        }
      }
      setData(nextData)
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Could not load dashboard data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    reload()
  }, [user.id, user.role])

  const action = async (request, successMessage) => {
    setError('')
    setNotice('')
    setSaving(true)
    try {
      await request()
      setNotice(successMessage)
      await reload()
      return true
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'The requested change could not be saved.')
      return false
    } finally {
      setSaving(false)
    }
  }

  const submitProfile = (event) => {
    event.preventDefault()
    const endpoint = user.role === 'student' ? '/students/profile' : '/recruiters/profile'
    action(() => API.put(endpoint, data.profile), 'Profile updated successfully.')
  }

  const submitJob = async (event) => {
    event.preventDefault()
    const succeeded = await action(
      () => editingJob
        ? API.put(`/jobs/${editingJob}`, jobForm)
        : API.post('/jobs', jobForm),
      editingJob ? 'Job posting updated.' : 'Job posted successfully.',
    )
    if (succeeded) {
      setJobForm(emptyJob)
      setEditingJob(null)
    }
  }

  const editJob = (job) => {
    setEditingJob(job.id)
    setJobForm(Object.fromEntries(
      Object.keys(emptyJob).map((field) => [field, job[field] ?? emptyJob[field]]),
    ))
    setSection('Jobs')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const changeApplicationStatus = (applicationId, status) => {
    const offer = offerInputs[applicationId] || {}
    const body = { status }
    if (status === 'offered') {
      body.offered_salary = offer.salary
      body.offer_currency = offer.currency || 'INR'
      body.offer_salary_period = offer.period || 'annual'
    }
    const endpoint = user.role === 'recruiter'
      ? `/recruiters/applications/${applicationId}/status`
      : `/admin/applications/${applicationId}/status`
    action(() => API.patch(endpoint, body), 'Application status updated.')
  }

  const updateAdminUser = (id, isActive) => action(
    () => API.patch(`/admin/users/${id}/status`, { is_active: isActive }),
    `Account ${isActive ? 'activated' : 'deactivated'}.`,
  )

  const updateCompany = (id, verification_status) => action(
    () => API.patch(`/admin/companies/${id}/verification`, { verification_status }),
    'Company verification updated.',
  )

  const updateJobStatus = (id, status) => action(
    () => API.patch(`/admin/jobs/${id}/status`, { status }),
    'Job status updated.',
  )

  const applyForJob = (job) => action(
    () => API.post(`/jobs/${job.id}/applications`, {}),
    `Application submitted for ${job.title}.`,
  )

  const profile = data.profile || {}

  return (
    <main className="portal">
      <header className="portal-header">
        <div>
          <button type="button" className="portal-brand" onClick={onHome}>PlaceConnect · Home</button>
          <span className="portal-role">{user.role} portal</span>
        </div>
        <div className="portal-user">
          <span>{user.email}</span>
          <button type="button" className="portal-button secondary" onClick={onLogout}>Log out</button>
        </div>
      </header>

      <div className="portal-layout">
        <aside className="portal-sidebar">
          <p className="portal-welcome">Welcome{profile.first_name ? `, ${profile.first_name}` : ''}</p>
          <nav aria-label="Dashboard sections">
            {tabs.map((tab) => (
              <button
                type="button"
                key={tab}
                className={`portal-nav-item ${section === tab ? 'active' : ''}`}
                onClick={() => { setSection(tab); setError(''); setNotice('') }}
              >
                {tab}
              </button>
            ))}
          </nav>
          <button type="button" className="portal-nav-item portal-logout-mobile" onClick={onLogout}>Log out</button>
        </aside>

        <section className="portal-content">
          <div className="portal-title-row">
            <div>
              <p className="portal-eyebrow">{user.role} workspace</p>
              <h1>{section}</h1>
            </div>
            <button type="button" className="portal-button secondary" onClick={reload} disabled={loading}>
              Refresh
            </button>
          </div>
          {error && <p className="portal-message error" role="alert">{error}</p>}
          {notice && <p className="portal-message success" role="status">{notice}</p>}
          {loading ? (
            <p className="portal-message" role="status">Loading your dashboard…</p>
          ) : (
            <>
              {section === 'Overview' && user.role !== 'admin' && (
                <Overview user={user} data={data} setSection={setSection} />
              )}
              {section === 'Available jobs' && user.role === 'student' && (
                <JobListings jobs={data.jobs || []} onApply={applyForJob} />
              )}
              {section === 'Applications' && user.role === 'student' && (
                <StudentApplications applications={data.applications || []} />
              )}
              {section === 'Profile' && user.role === 'student' && (
                <StudentProfile profile={profile} setProfile={(value) => setData({ ...data, profile: value })} onSubmit={submitProfile} saving={saving} />
              )}
              {section === 'Jobs' && user.role === 'recruiter' && (
                <RecruiterJobs
                  jobs={data.jobs || []}
                  form={jobForm}
                  setForm={setJobForm}
                  editingJob={editingJob}
                  onSubmit={submitJob}
                  onEdit={editJob}
                  onCancelEdit={() => { setEditingJob(null); setJobForm(emptyJob) }}
                  onDelete={(id) => action(() => API.delete(`/jobs/${id}`), 'Job posting removed.')}
                  saving={saving}
                />
              )}
              {section === 'Applications' && user.role === 'recruiter' && (
                <RecruiterApplications applications={data.applications || []} onChangeStatus={changeApplicationStatus} offerInputs={offerInputs} setOfferInputs={setOfferInputs} />
              )}
              {section === 'Company profile' && user.role === 'recruiter' && (
                <CompanyProfile profile={profile} setProfile={(value) => setData({ ...data, profile: value })} onSubmit={submitProfile} saving={saving} />
              )}
              {user.role === 'admin' && (
                <AdminSection
                  section={section}
                  statistics={data.statistics}
                  students={data.students || []}
                  recruiters={data.recruiters || []}
                  companies={data.companies || []}
                  jobs={data.jobs || []}
                  applications={data.applications || []}
                  onUpdateUser={updateAdminUser}
                  onUpdateCompany={updateCompany}
                  onUpdateJob={updateJobStatus}
                  onChangeStatus={changeApplicationStatus}
                  offerInputs={offerInputs}
                  setOfferInputs={setOfferInputs}
                />
              )}
            </>
          )}
        </section>
      </div>
    </main>
  )
}

function Overview({ user, data, setSection }) {
  const cards = user.role === 'admin'
    ? [
        ['Students', data.statistics?.registered_students],
        ['Verified companies', data.statistics?.verified_companies],
        ['Open jobs', data.statistics?.open_jobs],
        ['Applications', data.statistics?.total_applications],
      ]
    : user.role === 'recruiter'
      ? [
          ['Your jobs', data.jobs?.length],
          ['Applications', data.applications?.length],
          ['Company status', data.profile?.verification_status],
          ['Active openings', data.jobs?.filter((job) => job.status === 'open').length],
        ]
      : [
          ['Available jobs', data.jobs?.length],
          ['Applications', data.applications?.length],
          ['In review', data.applications?.filter((application) => ['screening', 'shortlisted', 'interview_scheduled'].includes(application.status)).length],
          ['Offers', data.applications?.filter((application) => ['offered', 'accepted'].includes(application.status)).length],
        ]

  return (
    <div className="portal-overview">
      <div className="portal-stat-grid">
        {cards.map(([label, value]) => (
          <article className="portal-stat-card" key={label}>
            <span>{label}</span>
            <strong>{value ?? '—'}</strong>
          </article>
        ))}
      </div>
      {user.role === 'student' && (
        <div className="portal-callout">
          <div><h2>Find your next opportunity</h2><p>Browse current openings and track each application from your dashboard.</p></div>
          <button type="button" className="portal-button" onClick={() => setSection('Available jobs')}>Browse jobs</button>
        </div>
      )}
      {user.role === 'recruiter' && (
        <div className="portal-callout">
          <div><h2>Recruiting activity</h2><p>Manage your job listings and review applicants from one place.</p></div>
          <button type="button" className="portal-button" onClick={() => setSection('Jobs')}>Manage jobs</button>
        </div>
      )}
    </div>
  )
}

function JobListings({ jobs, onApply }) {
  if (!jobs.length) return <p className="portal-empty">No open opportunities are available right now.</p>
  return <div className="portal-card-list">{jobs.map((job) => (
    <article className="portal-card" key={job.id}>
      <div className="portal-card-heading"><div><h2>{job.title}</h2><p>{job.company_name} · {job.location || 'Location flexible'}</p></div><span className="status-pill">{displayStatus(job.employment_type)}</span></div>
      <p>{job.description}</p>
      <div className="portal-card-meta">
        <span>{job.work_mode}</span>
        <span>{job.salary_min == null && job.salary_max == null ? 'Salary not specified' : `${job.salary_currency} ${job.salary_min ?? ''}${job.salary_max ? `–${job.salary_max}` : ''} / ${job.salary_period}`}</span>
        {job.application_deadline && <span>Deadline {new Date(`${job.application_deadline}T00:00:00`).toLocaleDateString()}</span>}
      </div>
      <button type="button" className="portal-button" onClick={() => onApply(job)}>Apply</button>
    </article>
  ))}</div>
}

function StudentApplications({ applications }) {
  if (!applications.length) return <p className="portal-empty">You have not applied to any jobs yet.</p>
  return <div className="portal-card-list">{applications.map((application) => (
    <article className="portal-card" key={application.id}>
      <div className="portal-card-heading"><div><h2>{application.title}</h2><p>{application.company_name} · {application.location || 'Location not specified'}</p></div><span className={`status-pill status-${application.status}`}>{displayStatus(application.status)}</span></div>
      <p>Applied {new Date(application.applied_at).toLocaleDateString()}</p>
    </article>
  ))}</div>
}

function StudentProfile({ profile, setProfile, onSubmit, saving }) {
  return <form className="portal-form" onSubmit={onSubmit}>
    <div className="portal-form-grid">
      <Field label="First name" value={profile.first_name} onChange={(value) => setProfile({ ...profile, first_name: value })} required />
      <Field label="Last name" value={profile.last_name} onChange={(value) => setProfile({ ...profile, last_name: value })} required />
      <Field label="Email" value={profile.email} disabled />
      <Field label="Phone" value={profile.phone} onChange={(value) => setProfile({ ...profile, phone: value })} />
      <Field label="Department" value={profile.department} onChange={(value) => setProfile({ ...profile, department: value })} />
      <Field label="Program" value={profile.program} onChange={(value) => setProfile({ ...profile, program: value })} />
      <Field label="Graduation year" type="number" value={profile.graduation_year} onChange={(value) => setProfile({ ...profile, graduation_year: value })} />
      <Field label="GPA" type="number" value={profile.gpa} onChange={(value) => setProfile({ ...profile, gpa: value })} />
      <Field label="GPA scale" type="number" value={profile.gpa_scale} onChange={(value) => setProfile({ ...profile, gpa_scale: value })} />
      <Field label="Resume URL" type="url" value={profile.resume_url} onChange={(value) => setProfile({ ...profile, resume_url: value })} />
      <Field label="LinkedIn URL" type="url" value={profile.linkedin_url} onChange={(value) => setProfile({ ...profile, linkedin_url: value })} />
    </div>
    <button className="portal-button" disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</button>
  </form>
}

function RecruiterJobs({ jobs, form, setForm, editingJob, onSubmit, onEdit, onCancelEdit, onDelete, saving }) {
  const field = (name, label, type = 'text') => (
    <label key={name}>{label}<input type={type} value={form[name] ?? ''} onChange={(event) => setForm({ ...form, [name]: event.target.value })} /></label>
  )
  return <div className="portal-two-column">
    <form className="portal-form job-editor" onSubmit={onSubmit}>
      <h2>{editingJob ? 'Edit job' : 'Post a job'}</h2>
      <div className="portal-form-grid">
        {field('title', 'Job title')}
        {field('location', 'Location')}
        <label>Employment type<select value={form.employment_type} onChange={(event) => setForm({ ...form, employment_type: event.target.value })}><option value="full_time">Full time</option><option value="internship">Internship</option><option value="contract">Contract</option></select></label>
        <label>Work mode<select value={form.work_mode} onChange={(event) => setForm({ ...form, work_mode: event.target.value })}><option value="onsite">On-site</option><option value="hybrid">Hybrid</option><option value="remote">Remote</option></select></label>
        {field('salary_min', 'Minimum salary', 'number')}
        {field('salary_max', 'Maximum salary', 'number')}
        {field('salary_currency', 'Salary currency')}
        <label>Salary period<select value={form.salary_period} onChange={(event) => setForm({ ...form, salary_period: event.target.value })}><option value="annual">Annual</option><option value="monthly">Monthly</option></select></label>
        {field('application_deadline', 'Application deadline', 'date')}
        {field('minimum_gpa', 'Minimum GPA', 'number')}
        {field('minimum_gpa_scale', 'GPA scale', 'number')}
        {field('graduation_year_min', 'Graduation year from', 'number')}
        {field('graduation_year_max', 'Graduation year to', 'number')}
      </div>
      <label>Job description<textarea required rows="5" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label>
      <div className="portal-form-actions">
        <button className="portal-button" disabled={saving}>{saving ? 'Saving…' : editingJob ? 'Save changes' : 'Publish job'}</button>
        {editingJob && <button className="portal-button secondary" type="button" onClick={onCancelEdit}>Cancel edit</button>}
      </div>
    </form>
    <div>
      <h2 className="portal-subheading">Your postings</h2>
      {!jobs.length ? <p className="portal-empty">You have not posted any jobs.</p> : (
        <div className="portal-card-list">{jobs.map((job) => (
          <article className="portal-card compact" key={job.id}>
            <div className="portal-card-heading"><div><h3>{job.title}</h3><p>{job.location || 'Location flexible'} · {job.application_count} application(s)</p></div><span className={`status-pill status-${job.status}`}>{displayStatus(job.status)}</span></div>
            <div className="portal-form-actions">
              <button className="portal-button secondary" type="button" onClick={() => onEdit(job)} disabled={job.status === 'cancelled'}>Edit</button>
              <button className="portal-button danger" type="button" onClick={() => onDelete(job.id)} disabled={job.status === 'cancelled'}>Remove</button>
            </div>
          </article>
        ))}</div>
      )}
    </div>
  </div>
}

function RecruiterApplications({ applications, onChangeStatus, offerInputs, setOfferInputs }) {
  if (!applications.length) return <p className="portal-empty">There are no applications for your jobs yet.</p>
  return <div className="portal-card-list">{applications.map((application) => (
    <ApplicationCard
      key={application.id}
      application={application}
      onChangeStatus={onChangeStatus}
      offerInputs={offerInputs}
      setOfferInputs={setOfferInputs}
    />
  ))}</div>
}

function ApplicationCard({ application, onChangeStatus, offerInputs, setOfferInputs }) {
  const [status, setStatus] = useState(application.status)
  const offer = offerInputs[application.id] || { salary: '', currency: 'INR', period: 'annual' }
  return <article className="portal-card compact">
    <div className="portal-card-heading"><div><h2>{application.first_name} {application.last_name}</h2><p>{application.student_email} · {application.title}</p></div><span className={`status-pill status-${application.status}`}>{displayStatus(application.status)}</span></div>
    <p>{[application.department, application.program, application.graduation_year && `Class of ${application.graduation_year}`, application.gpa != null && `GPA ${application.gpa}/${application.gpa_scale}`].filter(Boolean).join(' · ') || 'No academic details provided.'}</p>
    {application.resume_url_snapshot && <a className="portal-link" href={application.resume_url_snapshot} target="_blank" rel="noreferrer">View resume</a>}
    <div className="application-action">
      <label>Update status<select value={status} onChange={(event) => setStatus(event.target.value)}>{applicationStatuses.map((value) => <option key={value} value={value}>{displayStatus(value)}</option>)}</select></label>
      {status === 'offered' && (
        <>
          <label>Offer salary<input type="number" min="1" value={offer.salary} onChange={(event) => setOfferInputs({ ...offerInputs, [application.id]: { ...offer, salary: event.target.value } })} /></label>
          <label>Currency<input value={offer.currency} maxLength="3" onChange={(event) => setOfferInputs({ ...offerInputs, [application.id]: { ...offer, currency: event.target.value.toUpperCase() } })} /></label>
          <label>Period<select value={offer.period} onChange={(event) => setOfferInputs({ ...offerInputs, [application.id]: { ...offer, period: event.target.value } })}><option value="annual">Annual</option><option value="monthly">Monthly</option></select></label>
        </>
      )}
      <button type="button" className="portal-button" onClick={() => onChangeStatus(application.id, status)}>Save status</button>
    </div>
  </article>
}

function CompanyProfile({ profile, setProfile, onSubmit, saving }) {
  return <form className="portal-form" onSubmit={onSubmit}>
    <p className="portal-message">Verification status: <strong>{displayStatus(profile.verification_status)}</strong></p>
    <div className="portal-form-grid">
      <Field label="Company name" value={profile.company_name} onChange={(value) => setProfile({ ...profile, company_name: value })} required />
      <Field label="Website" type="url" value={profile.website} onChange={(value) => setProfile({ ...profile, website: value })} />
      <Field label="Industry" value={profile.industry} onChange={(value) => setProfile({ ...profile, industry: value })} />
      <Field label="Headquarters" value={profile.headquarters} onChange={(value) => setProfile({ ...profile, headquarters: value })} />
      <Field label="Job title" value={profile.job_title} onChange={(value) => setProfile({ ...profile, job_title: value })} />
      <Field label="Phone" value={profile.phone} onChange={(value) => setProfile({ ...profile, phone: value })} />
    </div>
    <label>Company description<textarea rows="4" value={profile.description || ''} onChange={(event) => setProfile({ ...profile, description: event.target.value })} /></label>
    <button className="portal-button" disabled={saving}>{saving ? 'Saving…' : 'Save company profile'}</button>
  </form>
}

function AdminSection({ section, statistics, students, recruiters, companies, jobs, applications, onUpdateUser, onUpdateCompany, onUpdateJob, onChangeStatus, offerInputs, setOfferInputs }) {
  if (section === 'Overview') {
    const rows = [
      ['Registered students', statistics?.registered_students],
      ['Verified companies', statistics?.verified_companies],
      ['Open jobs', statistics?.open_jobs],
      ['Total applications', statistics?.total_applications],
      ['Offers made', statistics?.offers_made],
      ['Placed students', statistics?.placed_students],
      ['Highest accepted package (annual INR)', statistics?.highest_accepted_package_inr_annual ?? '—'],
    ]
    return <div className="portal-stat-grid">{rows.map(([label, value]) => <article className="portal-stat-card" key={label}><span>{label}</span><strong>{value ?? '—'}</strong></article>)}</div>
  }
  if (section === 'Students') return <DataTable
    rows={students}
    columns={['email', 'first_name', 'last_name', 'department', 'program', 'graduation_year', 'is_active']}
    action={(row) => <button type="button" className={`portal-button ${row.is_active ? 'danger' : ''}`} onClick={() => onUpdateUser(row.id, !row.is_active)}>{row.is_active ? 'Deactivate' : 'Activate'}</button>}
  />
  if (section === 'Recruiters') return <DataTable
    rows={recruiters}
    columns={['email', 'company_name', 'job_title', 'verification_status', 'is_active']}
    action={(row) => <button type="button" className={`portal-button ${row.is_active ? 'danger' : ''}`} onClick={() => onUpdateUser(row.id, !row.is_active)}>{row.is_active ? 'Deactivate' : 'Activate'}</button>}
  />
  if (section === 'Companies') return <DataTable
    rows={companies}
    columns={['name', 'industry', 'verification_status', 'recruiter_count', 'job_count']}
    action={(row) => <select aria-label={`Verification status for ${row.name}`} value={row.verification_status} onChange={(event) => onUpdateCompany(row.id, event.target.value)}><option value="pending">Pending</option><option value="verified">Verified</option><option value="rejected">Rejected</option></select>}
  />
  if (section === 'Jobs') return <DataTable
    rows={jobs}
    columns={['title', 'company_name', 'recruiter_email', 'status', 'application_count']}
    action={(row) => <select aria-label={`Job status for ${row.title}`} value={row.status} onChange={(event) => onUpdateJob(row.id, event.target.value)}>{jobStatuses.map((status) => <option key={status} value={status}>{displayStatus(status)}</option>)}</select>}
  />
  if (section === 'Applications') return applications.length
    ? <div className="portal-card-list">{applications.map((application) => <ApplicationCard key={application.id} application={application} onChangeStatus={onChangeStatus} offerInputs={offerInputs} setOfferInputs={setOfferInputs} />)}</div>
    : <p className="portal-empty">There are no applications yet.</p>
  return <p className="portal-empty">Select a dashboard section.</p>
}

function DataTable({ rows, columns, action }) {
  if (!rows.length) return <p className="portal-empty">No records found.</p>
  return <div className="portal-table-scroll"><table className="portal-table">
    <thead><tr>{columns.map((column) => <th key={column}>{column.replaceAll('_', ' ')}</th>)}{action && <th>Actions</th>}</tr></thead>
    <tbody>{rows.map((row) => <tr key={row.id}>{columns.map((column) => <td key={column}>{typeof row[column] === 'boolean' ? row[column] ? 'Active' : 'Inactive' : row[column] ?? '—'}</td>)}{action && <td>{action(row)}</td>}</tr>)}</tbody>
  </table></div>
}

function Field({ label, type = 'text', value, onChange, required, disabled }) {
  return <label>{label}<input type={type} value={value ?? ''} onChange={onChange ? (event) => onChange(event.target.value) : undefined} required={required} disabled={disabled} /></label>
}

export default Dashboard
