import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, PackageOpen, Building2, Users, Truck,
  ChevronLeft, X,
} from 'lucide-react'
import BrandLogo from './BrandLogo'

const ALL_LINKS = [
  { to: '/',           label: 'Dashboard',  icon: LayoutDashboard, roles: ['admin']               },
  { to: '/donations',  label: 'Donations',  icon: PackageOpen,     roles: ['admin']               },
  { to: '/shelters',   label: 'Shelters',   icon: Building2,       roles: ['admin']               },
  { to: '/volunteers', label: 'Volunteers', icon: Users,           roles: ['admin', 'volunteer']  },
  { to: '/deliveries', label: 'Deliveries', icon: Truck,           roles: ['admin', 'volunteer']  },
]

export default function Sidebar({ collapsed, setCollapsed, mobileOpen, setMobileOpen, role }) {
  const links = ALL_LINKS.filter(l => l.roles.includes(role))

  return (
    <>
      {/* Mobile overlay backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-20 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`
          fixed lg:static inset-y-0 left-0 z-30
          flex flex-col bg-primary-700 text-white
          transition-all duration-300 ease-in-out min-h-screen shrink-0
          ${collapsed ? 'w-16' : 'w-60'}
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        {/* Logo row — expanded */}
        {!collapsed && (
          <div className="h-14 flex items-center border-b border-primary-600 px-4 gap-2.5">
            <BrandLogo size={28} className="ring-1 ring-white/30" />
            <span className="text-base font-bold tracking-wide whitespace-nowrap flex-1">Blanket Run</span>
            <button
              onClick={() => setCollapsed(true)}
              className="hidden lg:flex items-center justify-center text-primary-200 hover:text-white hover:bg-primary-600/60 rounded-lg p-1.5 transition-colors shrink-0"
              title="Collapse sidebar"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              onClick={() => setMobileOpen(false)}
              className="lg:hidden flex items-center justify-center text-primary-200 hover:text-white transition-colors"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {/* Icon-only header — collapsed */}
        {collapsed && (
          <div className="h-14 flex items-center justify-center border-b border-primary-600">
            <button
              onClick={() => setCollapsed(false)}
              className="flex items-center justify-center rounded-lg p-1 hover:bg-primary-600/60 transition-colors"
              title="Expand sidebar"
            >
              <BrandLogo size={28} className="ring-1 ring-white/30" />
            </button>
          </div>
        )}

        {/* Role badge */}
        {!collapsed && (
          <div className="px-4 py-2.5 border-b border-primary-600/50">
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${
              role === 'admin' ? 'bg-primary-500 text-white' : 'bg-blue-500 text-white'
            }`}>
              {role === 'admin' ? '🛡️ Admin' : '🚚 Volunteer'}
            </span>
          </div>
        )}
        {collapsed && (
          <div className="flex justify-center py-2 border-b border-primary-600/50">
            <span className="text-base" title={role === 'admin' ? 'Admin' : 'Volunteer'}>
              {role === 'admin' ? '🛡️' : '🚚'}
            </span>
          </div>
        )}

        {/* Nav links */}
        <nav className="flex-1 py-3">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              title={collapsed ? label : undefined}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 py-3 text-sm font-medium transition-all duration-200
                ${collapsed ? 'justify-center px-0' : 'px-5'}
                ${isActive ? 'bg-primary-600 border-r-2 border-white' : 'hover:bg-primary-600/60'}`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={18} className={`shrink-0 ${isActive ? 'text-white' : 'text-primary-200'}`} />
                  {!collapsed && <span className="whitespace-nowrap">{label}</span>}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  )
}
