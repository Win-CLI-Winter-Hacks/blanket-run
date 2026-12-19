import { useEffect, useState } from 'react'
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
import { getAccount, setAccessToken } from './services/api'

export default function App() {
  const [screen,     setScreen]     = useState('home')   // 'home' | 'login' | 'app'
  const [role,       setRole]       = useState(null)
  const [user,       setUser]       = useState(null)
  const [collapsed,  setCollapsed]  = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [expiresAt, setExpiresAt] = useState(0)

  const handleLogin = async ({ token, expiresIn }) => {
    setAccessToken(token)
    try {
      const account = await getAccount()
      setRole(account.role)
      setUser(account)
      setExpiresAt(Date.now() + expiresIn * 1000)
      setScreen('app')
    } catch (err) {
      setAccessToken(null)
      throw err
    }
  }

  const handleLogout = () => {
    setAccessToken(null)
    setExpiresAt(0)
    setRole(null)
    setUser(null)
    setScreen('home')
  }

  useEffect(() => {
    if (!expiresAt) return
    const timer = setTimeout(handleLogout, Math.max(0, expiresAt - Date.now()))
    return () => clearTimeout(timer)
  }, [expiresAt])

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
