import { useLocation } from 'react-router-dom'
import { Menu, LogOut, UserCircle } from 'lucide-react'
import BrandLogo from './BrandLogo'

const titles = {
  '/':           'Admin Dashboard',
  '/donations':  'Donation Inventory',
  '/shelters':   'Shelter Management',
  '/volunteers': 'Volunteer Dashboard',
  '/deliveries': 'My Deliveries',
}

export default function Navbar({ setMobileOpen, role, user, onLogout }) {
  const { pathname } = useLocation()
  return (
    <header className="h-14 bg-white border-b border-gray-200 flex items-center px-4 sm:px-6 gap-3 shadow-sm shrink-0">
      {/* Hamburger — mobile only */}
      <button
        onClick={() => setMobileOpen(v => !v)}
        className="lg:hidden text-gray-500 hover:text-gray-700 transition-colors"
        aria-label="Open menu"
      >
        <Menu size={20} />
      </button>

      <BrandLogo size={24} className="lg:hidden rounded-md" />
      <h1 className="text-base font-semibold text-gray-700 flex-1">{titles[pathname] ?? 'Blanket Run'}</h1>

      {/* User info */}
      {user && (
        <div className="hidden sm:flex items-center gap-2 text-sm text-gray-600">
          <UserCircle size={18} className="text-gray-400" />
          <span className="font-medium">{user.name}</span>
        </div>
      )}

      {/* Role badge */}
      <span className={`hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full ${
        role === 'admin' ? 'bg-primary-100 text-primary-700' : 'bg-blue-100 text-blue-700'
      }`}>
        {role === 'admin' ? '🛡️ Admin' : '🚚 Volunteer'}
      </span>

      {/* Logout */}
      <button
        onClick={onLogout}
        className="flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-red-600 border border-gray-200 hover:border-red-300 px-3 py-1.5 rounded-lg transition-colors"
        title="Sign out"
      >
        <LogOut size={14} />
        <span className="hidden sm:block">Sign Out</span>
      </button>
    </header>
  )
}
