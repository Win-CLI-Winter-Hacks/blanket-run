import { useEffect, useState } from 'react'
import { Truck, CheckCircle, XCircle, Clock, PackageOpen, Search } from 'lucide-react'
import { apiMessage, getDeliveries, getDonations, getShelters, updateDeliveryStatus } from '../services/api'
import { cleanDisplayName, formatItemLabel, formatVolunteerName } from '../utils/display'

// ── Helpers ───────────────────────────────────────────────────────────────────
const STATUS_META = {
  claimed:   { label: 'In Progress', badge: 'bg-blue-100 text-blue-700 border-blue-200',   icon: Clock,        dot: 'bg-blue-400'  },
  delivered: { label: 'Completed',   badge: 'bg-green-100 text-green-700 border-green-200', icon: CheckCircle,  dot: 'bg-green-500' },
  cancelled: { label: 'Cancelled',   badge: 'bg-red-100 text-red-700 border-red-200',       icon: XCircle,      dot: 'bg-red-400'   },
}

const ITEM_META = {
  blanket: { emoji: '🧣', color: 'text-blue-600'   },
  jacket:  { emoji: '🧥', color: 'text-purple-600' },
}

const VALID_TRANSITIONS = {
  claimed: ['delivered', 'cancelled'],
}

function timeAgo(iso) {
  if (!iso) return ''
  const diff = Math.floor((Date.now() - new Date(iso)) / 60000)
  if (diff < 1)  return 'just now'
  if (diff < 60) return `${diff}m ago`
  const h = Math.floor(diff / 60)
  if (h < 24)    return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function Deliveries({ currentUser }) {
  const [deliveries,   setDeliveries]   = useState([])
  const [loadError,    setLoadError]   = useState('')
  const [loading,      setLoading]      = useState(true)
  const [actionState,  setActionState]  = useState({})
  const [search,       setSearch]       = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [activeTab,    setActiveTab]    = useState('active')

  const load = () => {
    setLoading(true)
    setLoadError('')
    Promise.all([getDeliveries(), getDonations(), getShelters()])
      .then(([jobs, donations, shelters]) => {
        const stock = new Map(donations.map(d => [d.donationId, d]))
        const demand = new Map(shelters.map(s => [s.shelterId, s]))
        setDeliveries(jobs.map(job => ({
          ...job, pickup: stock.get(job.donationId), dropoff: demand.get(job.shelterId),
        })))
      })
      .catch(err => setLoadError(apiMessage(err, 'Could not load deliveries.')))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  if (loadError) return <p role="alert" className="p-6 text-red-600">{loadError}</p>

  // ── Derived stats ────────────────────────────────────────────────────────────
  const active    = deliveries.filter(d => d.status === 'claimed')
  const completed = deliveries.filter(d => d.status === 'delivered')
  const cancelled = deliveries.filter(d => d.status === 'cancelled')
  const totalDelivered = completed.reduce((s, d) => s + (d.quantity || 0), 0)

  // ── Filtering ────────────────────────────────────────────────────────────────
  const tabFiltered = activeTab === 'active' ? active : [...completed, ...cancelled]
  const filtered = tabFiltered.filter(d => {
    const q = search.trim().toLowerCase()
    const pickupName = cleanDisplayName(d.pickup?.centreName, '').toLowerCase()
    const pickupLoc = cleanDisplayName(d.pickup?.location, '').toLowerCase()
    const dropoffName = cleanDisplayName(d.dropoff?.name, '').toLowerCase()
    const dropoffLoc = cleanDisplayName(d.dropoff?.location, '').toLowerCase()
    const itemName = formatItemLabel(d.itemType).toLowerCase()
    const volunteerName = formatVolunteerName(d, currentUser).toLowerCase()
    const matchSearch = !q ||
      pickupName.includes(q) ||
      pickupLoc.includes(q) ||
      dropoffName.includes(q) ||
      dropoffLoc.includes(q) ||
      itemName.includes(q) ||
      volunteerName.includes(q)
    const matchStatus = !filterStatus || d.status === filterStatus
    return matchSearch && matchStatus
  })

  // ── Status update ─────────────────────────────────────────────────────────────
  const handleStatusUpdate = async (deliveryId, newStatus) => {
    setActionState(s => ({ ...s, [deliveryId]: { loading: true, error: '' } }))
    try {
      await updateDeliveryStatus({ deliveryId, status: newStatus })
      load()
    } catch (err) {
      const msg = apiMessage(err, 'Failed to update status.')
      setActionState(s => ({ ...s, [deliveryId]: { loading: false, error: msg } }))
    }
  }

  // ── Loading ───────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-64">
        <div className="flex flex-col items-center gap-3 text-gray-400">
          <div className="w-7 h-7 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm">Loading deliveries…</span>
        </div>
      </div>
    )
  }

  // ── Delivery card ─────────────────────────────────────────────────────────────
  const DeliveryCard = ({ d }) => {
    const smeta         = STATUS_META[d.status] || STATUS_META.claimed
    const imeta         = ITEM_META[d.itemType] || ITEM_META.blanket
    const itemLabel     = formatItemLabel(d.itemType)
    const pickupName    = cleanDisplayName(d.pickup?.centreName, 'Collection Centre')
    const pickupLoc     = cleanDisplayName(d.pickup?.location, '')
    const dropoffName   = cleanDisplayName(d.dropoff?.name, 'Shelter')
    const dropoffLoc    = cleanDisplayName(d.dropoff?.location, '')
    const volunteerName = formatVolunteerName(d, currentUser)
    const StatusIcon    = smeta.icon
    const state         = actionState[d.deliveryId] || {}
    const transitions   = VALID_TRANSITIONS[d.status] || []

    return (
      <div className={`bg-white rounded-xl border shadow-sm overflow-hidden transition-shadow hover:shadow-md ${
        d.status === 'claimed' ? 'border-blue-200' : d.status === 'delivered' ? 'border-green-200' : 'border-gray-100'
      }`}>
        {/* Header */}
        <div className={`px-4 py-3 flex items-center justify-between ${
          d.status === 'claimed' ? 'bg-blue-50' : d.status === 'delivered' ? 'bg-green-50' : 'bg-gray-50'
        }`}>
          <div className="flex items-center gap-2 min-w-0">
            <StatusIcon size={15} className={
              d.status === 'delivered' ? 'text-green-600' : d.status === 'cancelled' ? 'text-red-500' : 'text-blue-600'
            } />
            <span className="text-sm font-semibold text-gray-800 truncate">
              {itemLabel} Delivery
            </span>
          </div>
          <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border shrink-0 ${smeta.badge}`}>
            {smeta.label}
          </span>
        </div>

        {/* Body */}
        <div className="px-4 py-4 space-y-2.5">
          {/* Item type + quantity */}
          <div className="flex items-center justify-between">
            <span className={`text-sm font-medium ${imeta.color}`}>
              {imeta.emoji} {itemLabel}
            </span>
            <span className="text-xl font-bold text-gray-800">
              {d.quantity} <span className="text-xs font-normal text-gray-400">{d.quantity === 1 ? 'item' : 'items'}</span>
            </span>
          </div>

          {/* Details grid */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
            <div>
              <p className="text-gray-400 uppercase tracking-wide text-[10px]">Pickup</p>
              <p className="text-gray-700 font-medium">{pickupName}</p>
              {pickupLoc && <p className="text-gray-500">{pickupLoc}</p>}
            </div>
            <div>
              <p className="text-gray-400 uppercase tracking-wide text-[10px]">Drop-off</p>
              <p className="text-gray-700 font-medium">{dropoffName}</p>
              {dropoffLoc && <p className="text-gray-500">{dropoffLoc}</p>}
            </div>
            <div>
              <p className="text-gray-400 uppercase tracking-wide text-[10px]">Volunteer</p>
              <p className="text-gray-700 font-medium truncate">{volunteerName}</p>
            </div>
            <div>
              <p className="text-gray-400 uppercase tracking-wide text-[10px]">Updated</p>
              <p className="text-gray-500">{timeAgo(d.updatedAt)}</p>
            </div>
          </div>

          {/* Status timeline dots */}
          <div className="flex items-center gap-1 pt-1">
            {['claimed', 'delivered'].map((step, idx) => {
              const reached = d.status === 'delivered' ? true : d.status === 'claimed' && step === 'claimed'
              const isCancelled = d.status === 'cancelled'
              return (
                <div key={step} className="flex items-center gap-1 flex-1">
                  <div className={`w-2 h-2 rounded-full shrink-0 ${
                    isCancelled && step === 'claimed' ? 'bg-red-400' :
                    reached ? (step === 'delivered' ? 'bg-green-500' : 'bg-blue-400') : 'bg-gray-200'
                  }`} />
                  <span className={`text-[10px] truncate ${reached ? 'text-gray-600' : 'text-gray-300'}`}>
                    {step === 'claimed' ? 'Claimed' : 'Delivered'}
                  </span>
                  {idx === 0 && <div className={`flex-1 h-px mx-1 ${d.status === 'delivered' ? 'bg-green-300' : 'bg-gray-200'}`} />}
                </div>
              )
            })}
          </div>
        </div>

        {/* Actions */}
        {(transitions.length > 0 || state.error) && (
          <div className="px-4 pb-4 space-y-2 border-t border-gray-100 pt-3">
            {state.error && (
              <p className="text-xs text-red-500">{state.error}</p>
            )}
            {transitions.length > 0 && (
              <div className="flex gap-2">
                {transitions.map(t => (
                  <button
                    key={t}
                    onClick={() => handleStatusUpdate(d.deliveryId, t)}
                    disabled={state.loading}
                    className={`flex-1 text-sm font-medium py-2 rounded-lg transition-colors disabled:opacity-50 ${
                      t === 'delivered'
                        ? 'bg-primary-600 hover:bg-primary-700 text-white'
                        : 'bg-red-50 hover:bg-red-100 text-red-600 border border-red-200'
                    }`}
                  >
                    {state.loading ? (
                      <span className="flex items-center justify-center gap-1.5">
                        <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                        Updating…
                      </span>
                    ) : t === 'delivered' ? '✓ Mark Complete' : '✕ Cancel'}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="p-4 sm:p-6 space-y-5">

      {/* ── Summary cards ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
          <div className="p-2 bg-blue-50 rounded-lg shrink-0"><Truck size={18} className="text-blue-600" /></div>
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">In Progress</p>
            <p className="text-xl font-bold text-gray-800">{active.length}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
          <div className="p-2 bg-green-50 rounded-lg shrink-0"><CheckCircle size={18} className="text-green-600" /></div>
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">Completed</p>
            <p className="text-xl font-bold text-gray-800">{completed.length}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
          <div className="p-2 bg-primary-50 rounded-lg shrink-0"><PackageOpen size={18} className="text-primary-600" /></div>
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">Items Delivered</p>
            <p className="text-xl font-bold text-gray-800">{totalDelivered}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
          <div className="p-2 bg-red-50 rounded-lg shrink-0"><XCircle size={18} className="text-red-500" /></div>
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">Cancelled</p>
            <p className="text-xl font-bold text-gray-800">{cancelled.length}</p>
          </div>
        </div>
      </div>

      {/* ── Tabs + filters ── */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        {/* Tabs */}
        <div className="flex bg-gray-100 rounded-lg p-1 gap-1 w-fit">
          {[
            { key: 'active',  label: `Active (${active.length})` },
            { key: 'history', label: `History (${completed.length + cancelled.length})` },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => { setActiveTab(tab.key); setFilterStatus('') }}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${
                activeTab === tab.key ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search + status filter */}
        <div className="flex gap-2">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search deliveries…"
              className="pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 w-44"
            />
          </div>
          {activeTab === 'history' && (
            <select
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
              className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white"
            >
              <option value="">All statuses</option>
              <option value="delivered">✓ Completed</option>
              <option value="cancelled">✕ Cancelled</option>
            </select>
          )}
        </div>
      </div>

      {/* ── Cards ── */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
          <Truck size={40} className="mb-3 text-gray-300" />
          <p className="text-sm font-medium">
            {activeTab === 'active' ? 'No active deliveries' : 'No delivery history'}
          </p>
          <p className="text-xs mt-1">
            {search ? 'Try adjusting your search.' : activeTab === 'active' ? 'Claim a pickup from the Volunteer Dashboard.' : 'Completed and cancelled deliveries will appear here.'}
          </p>
        </div>
      ) : (
        <>
          <p className="text-xs text-gray-400">{filtered.length} deliver{filtered.length !== 1 ? 'ies' : 'y'}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map(d => <DeliveryCard key={d.deliveryId} d={d} />)}
          </div>
        </>
      )}
    </div>
  )
}
