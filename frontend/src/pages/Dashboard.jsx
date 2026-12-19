import { useEffect, useState } from 'react'
import {
  PackageOpen, Warehouse, Clock, CheckCircle,
  Building2, Users, Truck, Lightbulb, TrendingUp,
} from 'lucide-react'
import StatCard from '../components/StatCard'
import { apiMessage, getDonations, getShelters, getDeliveries, getRecommendations } from '../services/api'
import { cleanDisplayName, formatItemLabel } from '../utils/display'

// ── Helpers ───────────────────────────────────────────────────────────────────
const PRIORITY_BADGE = {
  high:   'bg-red-100 text-red-700',
  medium: 'bg-yellow-100 text-yellow-700',
  low:    'bg-green-100 text-green-700',
}

const STATUS_BADGE = {
  delivered: 'bg-green-100 text-green-700',
  claimed:   'bg-blue-100 text-blue-700',
  cancelled: 'bg-red-100 text-red-700',
}

function timeAgo(iso) {
  const diff = Math.floor((Date.now() - new Date(iso)) / 60000)
  if (diff < 1)  return 'just now'
  if (diff < 60) return `${diff}m ago`
  const h = Math.floor(diff / 60)
  if (h < 24)    return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

function ProgressBar({ value, max, color = 'bg-primary-500' }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0
  return (
    <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
      <div className={`${color} h-1.5 rounded-full transition-all`} style={{ width: `${pct}%` }} />
    </div>
  )
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function Dashboard() {
  const [donations,       setDonations]       = useState([])
  const [shelters,        setShelters]        = useState([])
  const [deliveries,      setDeliveries]      = useState([])
  const [recommendations, setRecommendations] = useState([])
  const [loading,         setLoading]         = useState(true)
  const [loadError,       setLoadError]       = useState('')
  useEffect(() => {
    Promise.all([getDonations(), getShelters(), getDeliveries(), getRecommendations()])
      .then(([d, s, del, rec]) => {
        setDonations(d)
        setShelters(s)
        setDeliveries(del)
        setRecommendations(rec)
      })
      .catch(err => setLoadError(apiMessage(err, 'Could not load the dashboard.')))
      .finally(() => setLoading(false))
  }, [])

  // ── Derived stats ────────────────────────────────────────────────────────────
  const totalDonations    = donations.reduce((s, d) => s + (d.totalQuantity     || 0), 0)
  const totalAvailable    = donations.reduce((s, d) => s + (d.availableQuantity || 0), 0)
  const totalReserved     = donations.reduce((s, d) => s + (d.reservedQuantity  || 0), 0)
  const totalDelivered    = deliveries.filter(d => d.status === 'delivered').reduce((s, d) => s + (d.quantity || 0), 0)
  const pendingDeliveries = deliveries.filter(d => d.status === 'claimed').length
  const activeVolunteers  = [...new Set(deliveries.filter(d => d.status === 'claimed').map(d => d.volunteerId))].length

  const blanketAvailable = donations.filter(d => d.itemType === 'blanket').reduce((s, d) => s + (d.availableQuantity || 0), 0)
  const jacketAvailable  = donations.filter(d => d.itemType === 'jacket').reduce((s, d)  => s + (d.availableQuantity || 0), 0)
  const stockTotal       = blanketAvailable + jacketAvailable || 1

  // Activity feed — merge donations + deliveries sorted by time
  const activityFeed = [
    ...donations.map(d => ({
      time: d.createdAt,
      type: 'donation',
      label: `${cleanDisplayName(d.centreName, 'Collection Centre')} added ${d.totalQuantity} ${formatItemLabel(d.itemType).toLowerCase()}s`,
    })),
    ...deliveries.map(d => ({
      time: d.updatedAt,
      type: 'delivery',
      label: `${formatItemLabel(d.itemType)} delivery — ${d.quantity} ${d.quantity === 1 ? 'item' : 'items'}`,
      status: d.status,
    })),
  ]
    .filter(a => a.time)
    .sort((a, b) => new Date(b.time) - new Date(a.time))
    .slice(0, 8)

  if (loadError) return <p role="alert" className="p-6 text-red-600">{loadError}</p>

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-64">
        <div className="flex flex-col items-center gap-3 text-gray-400">
          <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm">Loading dashboard…</span>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 sm:p-6 space-y-6">

      {/* ── Row 1: Primary stats ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Total Donations"  value={totalDonations}   icon={PackageOpen} color="green"  />
        <StatCard label="Available Stock"  value={totalAvailable}   icon={Warehouse}   color="blue"   />
        <StatCard label="Reserved Stock"   value={totalReserved}    icon={Clock}       color="yellow" />
        <StatCard label="Delivered"        value={totalDelivered}   icon={CheckCircle} color="green"  />
      </div>

      {/* ── Row 2: Secondary stats ── */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <StatCard label="Shelters"           value={shelters.length}   icon={Building2} color="blue"   />
        <StatCard label="Active Volunteers"  value={activeVolunteers}  icon={Users}     color="yellow" />
        <StatCard label="Pending Deliveries" value={pendingDeliveries} icon={Truck}     color="red"    />
      </div>

      {/* ── Row 3: Stock breakdown + Shelter urgency ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">

        {/* Stock distribution */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 space-y-4">
          <h2 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
            <TrendingUp size={16} className="text-primary-600" /> Available Stock Breakdown
          </h2>
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-600">🧣 Blankets</span>
                <span className="font-semibold text-gray-800">{blanketAvailable}</span>
              </div>
              <ProgressBar value={blanketAvailable} max={stockTotal} color="bg-primary-500" />
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-600">🧥 Jackets</span>
                <span className="font-semibold text-gray-800">{jacketAvailable}</span>
              </div>
              <ProgressBar value={jacketAvailable} max={stockTotal} color="bg-blue-400" />
            </div>
          </div>
          <div className="pt-2 border-t border-gray-100 flex justify-between text-xs text-gray-400">
            <span>Total available: <span className="font-semibold text-gray-600">{totalAvailable}</span></span>
            <span>Reserved: <span className="font-semibold text-gray-600">{totalReserved}</span></span>
          </div>
        </div>

        {/* Shelter urgency breakdown */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 space-y-3">
          <h2 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
            <Building2 size={16} className="text-blue-500" /> Shelter Fulfilment
          </h2>
          {shelters.length === 0 ? (
            <p className="text-sm text-gray-400">No shelters registered.</p>
          ) : (
            <ul className="space-y-3">
              {shelters.map(s => {
                const totalReq = (s.requiredBlankets || 0) + (s.requiredJackets || 0)
                const fulfilled = (s.fulfilledBlankets || 0) + (s.fulfilledJackets || 0)
                const pct = totalReq > 0 ? Math.round((fulfilled / totalReq) * 100) : 0
                return (
                  <li key={s.shelterId}>
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-700 font-medium">{cleanDisplayName(s.name, 'Shelter')}</span>
                        <span className={`px-1.5 py-0.5 rounded-full text-xs font-medium capitalize ${PRIORITY_BADGE[s.priority] || 'bg-gray-100 text-gray-600'}`}>
                          {s.priority}
                        </span>
                      </div>
                      <span className="text-xs text-gray-500">{fulfilled}/{totalReq} ({pct}%)</span>
                    </div>
                    <ProgressBar
                      value={fulfilled}
                      max={totalReq}
                      color={pct === 100 ? 'bg-green-500' : s.priority === 'high' ? 'bg-red-400' : 'bg-primary-500'}
                    />
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>

      {/* ── Row 4: Recommendations + Activity feed ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">

        {/* Allocation recommendations */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 space-y-3">
          <div>
            <h2 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
              <Lightbulb size={16} className="text-yellow-500" /> Allocation Recommendations
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">Suggested only — not confirmed reservations.</p>
          </div>
          {recommendations.length === 0 ? (
            <p className="text-sm text-gray-400">No recommendations available.</p>
          ) : (
            <ul className="space-y-2">
              {recommendations.map((r, i) => (
                <li key={i} className="flex items-center justify-between text-sm bg-yellow-50 rounded-lg px-3 py-2">
                  <div className="min-w-0">
                    <p className="text-gray-700 truncate">{cleanDisplayName(r.centreName, 'Collection Centre')} → {cleanDisplayName(r.shelterName, 'Shelter')}</p>
                    <p className="text-xs text-gray-400 capitalize">{r.itemType}</p>
                  </div>
                  <span className="ml-3 shrink-0 font-semibold text-yellow-700 bg-yellow-100 px-2 py-0.5 rounded-full text-xs">
                    {r.quantity} units
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Activity feed */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 space-y-3">
          <h2 className="text-sm font-semibold text-gray-700">Recent Activity</h2>
          {activityFeed.length === 0 ? (
            <p className="text-sm text-gray-400">No activity yet.</p>
          ) : (
            <ul className="space-y-3">
              {activityFeed.map((a, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className={`mt-0.5 w-2 h-2 rounded-full shrink-0 ${
                    a.type === 'donation' ? 'bg-primary-500' :
                    a.status === 'delivered' ? 'bg-green-500' :
                    a.status === 'cancelled' ? 'bg-red-400' : 'bg-blue-400'
                  }`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-700 truncate">{a.label}</p>
                    {a.status && (
                      <span className={`text-xs font-medium capitalize px-1.5 py-0.5 rounded-full ${STATUS_BADGE[a.status] || 'bg-gray-100 text-gray-600'}`}>
                        {a.status}
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-gray-400 shrink-0">{timeAgo(a.time)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

    </div>
  )
}
