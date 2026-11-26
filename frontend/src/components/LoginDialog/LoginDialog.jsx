import React, { useEffect, useRef, useState } from 'react'
import API from '../../services/api.js'
import './LoginDialog.css'

function LoginDialog({ role, onClose, onAuthenticated }) {
  const dialogRef = useRef(null)
  const [isRegistering, setIsRegistering] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    email: '',
    password: '',
    first_name: '',
    last_name: '',
    phone: '',
    department: '',
    program: '',
    graduation_year: '',
    company_name: '',
    company_website: '',
    industry: '',
    job_title: '',
  })

  useEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()

    return () => {
      if (dialog?.open) dialog.close()
    }
  }, [])

  const isAdmin = role === 'Admin'
  const updateField = (event) => {
    setForm({ ...form, [event.target.name]: event.target.value })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data } = await API.post(
        isRegistering ? '/auth/register' : '/auth/login',
        isRegistering ? { ...form, role: role.toLowerCase() } : {
          email: form.email,
          password: form.password,
        },
      )
      if (
        !data ||
        typeof data.token !== 'string' ||
        !data.user ||
        typeof data.user.role !== 'string'
      ) {
        setError('The authentication endpoint returned an invalid response. Restart the configured backend.')
        return
      }
      if (data.user.role !== role.toLowerCase()) {
        setError(`This account is registered as ${data.user.role}. Choose the matching portal.`)
        return
      }
      onAuthenticated(data)
    } catch (requestError) {
      if (requestError.response) {
        setError(
          requestError.response.data?.error ||
            `The server returned an unexpected response (${requestError.response.status}).`,
        )
      } else {
        setError('Cannot reach the API. Check that the backend is running and connected to PostgreSQL.')
      }
    } finally {
      setLoading(false)
    }
  }

  const changeMode = () => {
    setError('')
    setIsRegistering(!isRegistering)
  }

  return (
    <dialog
      className="login-dialog"
      ref={dialogRef}
      aria-labelledby="login-dialog-title"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <button
        className="login-dialog-close"
        onClick={onClose}
        aria-label="Close dialog"
        type="button"
      >
        &times;
      </button>
      <span className="login-dialog-tag">PlaceConnect portal</span>
      <h2 id="login-dialog-title">{role} {isRegistering ? 'registration' : 'login'}</h2>
      <p className="login-dialog-intro">
        {isRegistering
          ? 'Create your account to access placement opportunities.'
          : 'Sign in to continue to your placement dashboard.'}
      </p>
      {error && <p className="form-message error" role="alert">{error}</p>}
      <form className="auth-form" onSubmit={handleSubmit}>
        {isRegistering && role === 'Student' && (
          <>
            <div className="form-row">
              <label>First name<input name="first_name" autoComplete="given-name" required value={form.first_name} onChange={updateField} /></label>
              <label>Last name<input name="last_name" autoComplete="family-name" required value={form.last_name} onChange={updateField} /></label>
            </div>
            <label>Department<input name="department" value={form.department} onChange={updateField} /></label>
            <label>Program<input name="program" value={form.program} onChange={updateField} /></label>
            <label>Graduation year<input name="graduation_year" type="number" min="1900" max="2200" value={form.graduation_year} onChange={updateField} /></label>
          </>
        )}
        {isRegistering && role === 'Recruiter' && (
          <>
            <label>Company name<input name="company_name" required value={form.company_name} onChange={updateField} /></label>
            <label>Company website<input name="company_website" type="url" value={form.company_website} onChange={updateField} /></label>
            <label>Industry<input name="industry" value={form.industry} onChange={updateField} /></label>
            <label>Job title<input name="job_title" value={form.job_title} onChange={updateField} /></label>
          </>
        )}
        <label>Email address
          <input name="email" type="email" autoComplete="email" required value={form.email} onChange={updateField} />
        </label>
        <label>Password
          <span className="password-field">
            <input
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete={isRegistering ? 'new-password' : 'current-password'}
              minLength={isRegistering ? 8 : undefined}
              maxLength={72}
              required
              value={form.password}
              onChange={updateField}
            />
            <button type="button" className="password-toggle" onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </span>
        </label>
        <button className="auth-submit" type="submit" disabled={loading}>
          {loading ? 'Please wait…' : isRegistering ? 'Create account' : 'Sign in'}
        </button>
      </form>
      {!isAdmin && (
        <button className="auth-mode-toggle" type="button" onClick={changeMode}>
          {isRegistering ? 'Already have an account? Sign in' : 'New here? Create an account'}
        </button>
      )}
    </dialog>
  )
}

export default LoginDialog
