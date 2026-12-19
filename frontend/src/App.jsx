import { useCallback, useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import HomePage    from './pages/HomePage'
import LoginPage   from './pages/LoginPage'
import Dashboard   from './pages/Dashboard'
import Donations   from './pages/Donations'
import Shelters    from './pages/Shelters'
import Volunteers  from './pages/Volunteers'
import Deliveries  from './pages/Deliveries'
import Sidebar     from './components/Sidebar'
import Navbar      from './components/Navbar'
import BrandLogo   from './components/BrandLogo'
import { getAccount, setAccessToken, setUnauthorizedHandler } from './services/api'
import { clearSession, loadSession, saveSession } from './services/auth'

export default function App() {
  const [screen,     setScreen]     = useState('home')   // 'home' | 'login' | 'app'
  const [role,       setRole]       = useState(null)
  const [user,       setUser]       = useState(null)
  const [collapsed,  setCollapsed]  = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [expiresAt,  setExpiresAt]  = useState(0)
  const [restoring,  setRestoring]  = useState(() => Boolean(loadSession()))

  const handleLogout = useCallback(() => {
    clearSession()
    setAccessToken(null)
    setExpiresAt(0)
    setRole(null)
    setUser(null)
    setScreen('home')
  }, [])

  const handleLogin = async ({ token, expiresIn }) => {
    const nextExpiresAt = Date.now() + expiresIn * 1000
    setAccessToken(token)
    try {
      const account = await getAccount()
      saveSession({ token, expiresAt: nextExpiresAt })
      setRole(account.role)
      setUser(account)
      setExpiresAt(nextExpiresAt)
      setScreen('app')
    } catch (err) {
      clearSession()
      setAccessToken(null)
      throw err
    }
  }

  // Restore saved session on page refresh and re-verify role/account with the backend.
  useEffect(() => {
    const session = loadSession()
    if (!session) {
      setRestoring(false)
      return
    }

    let cancelled = false
    setAccessToken(session.token)
    getAccount()
      .then(account => {
        if (cancelled) return
        setRole(account.role)
        setUser(account)
        setExpiresAt(session.expiresAt)
        setScreen('app')
      })
      .catch(() => {
        if (cancelled) return
        clearSession()
        setAccessToken(null)
        setScreen('home')
      })
      .finally(() => {
        if (!cancelled) setRestoring(false)
      })

    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(handleLogout)
    return () => setUnauthorizedHandler(null)
  }, [handleLogout])

  useEffect(() => {
    if (!expiresAt) return
    const timer = setTimeout(handleLogout, Math.max(0, expiresAt - Date.now()))
    return () => clearTimeout(timer)
  }, [expiresAt, handleLogout])

  if (restoring) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-gray-500">
          <BrandLogo size={44} className="rounded-xl shadow-md shadow-primary-200" />
          <div className="w-6 h-6 border-2 border-primary-600 border-t-transparent rounded-full animate-spin" />
          <span className="font-sans text-sm">Restoring your session…</span>
        </div>
      </div>
    )
  }

  if (screen === 'home') {
    return <HomePage onGetStarted={() => setScreen('login')} />
  }

  if (screen === 'login') {
    return <LoginPage onLogin={handleLogin} onBack={() => setScreen('home')} />
  }

  const defaultRoute = role === 'volunteer' ? '/volunteers' : '/'

  return (
    <BrowserRouter>
      <div className="flex h-screen bg-gray-50 overflow-hidden">
        <Sidebar
          collapsed={collapsed}
          setCollapsed={setCollapsed}
          mobileOpen={mobileOpen}
          setMobileOpen={setMobileOpen}
          role={role}
        />
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <Navbar
            setMobileOpen={setMobileOpen}
            role={role}
            user={user}
            onLogout={handleLogout}
          />
          <main className="flex-1 overflow-y-auto">
            <Routes>
              {role === 'admin' && (
                <>
                  <Route path="/"          element={<Dashboard />} />
                  <Route path="/donations" element={<Donations />} />
                  <Route path="/shelters"  element={<Shelters />} />
                </>
              )}
              <Route path="/volunteers" element={<Volunteers canClaim={role === 'volunteer'} />} />
              <Route path="/deliveries" element={<Deliveries currentUser={user} />} />
              <Route path="*"           element={<Navigate to={defaultRoute} replace />} />
            </Routes>
          </main>
        </div>
      </div>
    </BrowserRouter>
  )
}
