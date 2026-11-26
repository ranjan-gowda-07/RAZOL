import React, { useEffect, useState } from 'react'
import API from './services/api.js'
import Navbar from './components/Navbar/Navbar.jsx'
import Hero from './components/Hero/Hero.jsx'
import Stats from './components/Stats/Stats.jsx'
import Companies from './components/Companies/Companies.jsx'
import Jobs from './components/Jobs/Jobs.jsx'
import About from './components/About/About.jsx'
import Footer from './components/Footer/Footer.jsx'
import LoginDialog from './components/LoginDialog/LoginDialog.jsx'
import Dashboard from './components/Dashboard/Dashboard.jsx'

function App() {
  const [loginRole, setLoginRole] = useState(null)
  const [user, setUser] = useState(null)
  const [showDashboard, setShowDashboard] = useState(false)
  const [restoringSession, setRestoringSession] = useState(true)
  const [sessionError, setSessionError] = useState('')

  useEffect(() => {
    const token = sessionStorage.getItem('placeconnect_token')
    if (!token) {
      setRestoringSession(false)
      return
    }
    API.get('/auth/me')
      .then(({ data }) => {
        setUser(data.user)
        setShowDashboard(true)
      })
      .catch((error) => {
        sessionStorage.removeItem('placeconnect_token')
        setSessionError(error.response?.data?.error || 'Your session expired. Please sign in again.')
      })
      .finally(() => setRestoringSession(false))
  }, [])

  const handleAuthenticated = ({ token, user: authenticatedUser }) => {
    sessionStorage.setItem('placeconnect_token', token)
    setUser(authenticatedUser)
    setShowDashboard(true)
    setLoginRole(null)
    setSessionError('')
  }

  const handleLogout = () => {
    sessionStorage.removeItem('placeconnect_token')
    setUser(null)
    setShowDashboard(false)
  }

  if (restoringSession) {
    return <main className="app-loading" role="status">Restoring your session…</main>
  }

  if (user && showDashboard) {
    return <Dashboard user={user} onLogout={handleLogout} onHome={() => setShowDashboard(false)} />
  }

  return (
    <div className="app">
      {sessionError && <p className="session-notice" role="alert">{sessionError}</p>}
      <Navbar onLogin={setLoginRole} user={user} onLogout={handleLogout} onDashboard={() => setShowDashboard(true)} />
      <Hero onLogin={setLoginRole} user={user} onDashboard={() => setShowDashboard(true)} />
      <Stats />
      <Companies />
      <Jobs user={user} onLogin={setLoginRole} />
      <About />
      <Footer onLogin={setLoginRole} />
      {loginRole && (
        <LoginDialog role={loginRole} onClose={() => setLoginRole(null)} onAuthenticated={handleAuthenticated} />
      )}
    </div>
  )
}

export default App
