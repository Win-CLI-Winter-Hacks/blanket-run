import { useEffect, useState } from 'react'
import { Lightbulb, AlertCircle, Users, PackageOpen, ArrowRight, MapPin, Search } from 'lucide-react'
import { apiMessage, getDonations, getShelters, getAllocationPlan, getDeliveries, claimDelivery } from '../services/api'
import { cleanDisplayName, formatItemCount } from '../utils/display'

// ── Helpers ───────────────────────────────────────────────────────────────────
const PRIORITY_META = {
  high:   { label: 'High',   icon: '🔴', badge: 'bg-red-100 text-red-700 border-red-200',       header: 'bg-red-50',    border: 'border-red-200'    },
  medium: { label: 'Medium', icon: '🟡', badge: 'bg-yellow-100 text-yellow-700 border-yellow-200', header: 'bg-yellow-50', border: 'border-yellow-200' },
  low:    { label: 'Low',    icon: '🟢', badge: 'bg-green-100 text-green-700 border-green-200',  header: 'bg-green-50',  border: 'border-green-200'  },
}

const ITEM_META = {
  blanket: { emoji: '🧣', color: 'bg-blue-50 text-blue-700 border-blue-100'     },
  jacket:  { emoji: '🧥', color: 'bg-purple-50 text-purple-700 border-purple-100' },
}

const ITEM_TYPES  = ['blanket', 'jacket']
const PRIORITIES  = ['high', 'medium', 'low']

// ── Component ─────────────────────────────────────────────────────────────────
export default function Volunteers({ canClaim }) {
  const [recommendations, setRecommendations] = useState([])
  const [donations,       setDonations]       = useState([])
  const [shelters,        setShelters]        = useState([])
  const [loading,         setLoading]         = useState(true)
  const [claimState,      setClaimState]      = useState({})
  const [deliveries,     setDeliveries]      = useState([])
  const [unmet,          setUnmet]           = useState([])
  const [flags,          setFlags]           = useState([])
  const [notice,         setNotice]          = useState('')
  const [loadError,      setLoadError]       = useState('')
  const [filterType,      setFilterType]      = useState('')
  const [filterPriority,  setFilterPriority]  = useState('')
  const [search,          setSearch]          = useState('')

  const load = () => {
    setLoading(true)
    setLoadError('')
    Promise.all([getAllocationPlan(), getDonations(), getShelters(), getDeliveries()])
      .then(([plan, don, she, jobs]) => {
        setRecommendations(plan.recommendations)
        setUnmet(plan.unmetDemand)
        setFlags(plan.reviewFlags)
        setDonations(don)
        setShelters(she)
        setDeliveries(jobs)
      })
      .catch(err => setLoadError(apiMessage(err, 'Could not load pickup opportunities.')))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  // ── Lookup helpers ────────────────────────────────────────────────────────────
  const getDonation = (id) => donations.find(d => d.donationId === id)
  const getShelter  = (id) => shelters.find(s => s.shelterId  === id)

  // ── Enriched recommendations ─────────────────────────────────────────────────
  const enriched = recommendations.map(rec => ({
    ...rec,
    donation: getDonation(rec.donationId),
    shelter:  getShelter(rec.shelterId),
  }))

  // ── Derived stats ────────────────────────────────────────────────────────────
  const highUrgencyCount  = enriched.filter(r => (r.shelter?.priority || r.priority) === 'high').length
  const totalClaimable    = enriched.reduce((s, r) => s + (r.quantity || 0), 0)

  // ── Filtering ────────────────────────────────────────────────────────────────
  const filtered = enriched.filter(r => {
    const priority    = r.shelter?.priority || r.priority || ''
    const centreName  = cleanDisplayName(r.donation?.centreName || r.centreName, '').toLowerCase()
    const shelterName = cleanDisplayName(r.shelter?.name || r.shelterName, '').toLowerCase()
    const q           = search.trim().toLowerCase()
    const matchType     = !filterType     || r.itemType === filterType
    const matchPriority = !filterPriority || priority   === filterPriority
    const matchSearch   = !q              || centreName.includes(q) || shelterName.includes(q)
    return matchType && matchPriority && matchSearch
  })

  // ── Claim handler ─────────────────────────────────────────────────────────────
  const handleClaim = async (rec, slot) => {
    setNotice('')
    const previous = claimState[slot]
    const deliveryId = previous?.quantity === rec.quantity
      ? previous.deliveryId
      : crypto.randomUUID()
    const attempt = { deliveryId, quantity: rec.quantity }
    setClaimState(s => ({ ...s, [slot]: { ...attempt, loading: true } }))
    try {
      await claimDelivery({
        donationId:  rec.donationId,
        shelterId:   rec.shelterId,
        deliveryId,
        quantity:    rec.quantity,
      })
      setClaimState(s => ({ ...s, [slot]: { success: true } }))
      setNotice('Pickup reserved. Open Deliveries to update its status.')
      load()
    } catch (err) {
      const msg = apiMessage(err, 'Claim failed. Please try again.')
      setClaimState(s => ({ ...s, [slot]: { ...attempt, error: msg } }))
    }
  }

  if (loadError) {
    return <p role="alert" className="p-6 text-red-600">{loadError}</p>
  }

  // ── Loading state ─────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-64">
        <div className="flex flex-col items-center gap-3 text-gray-400">
          <div className="w-7 h-7 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm">Loading opportunities…</span>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 sm:p-6 space-y-5">
      {notice && <p role="status" className="text-sm text-green-700">{notice}</p>}
      {unmet.length > 0 && (
        <details className="rounded-lg border bg-white p-4 text-sm">
          <summary className="cursor-pointer font-medium">Unmet shelter demand</summary>
          <ul className="mt-2 space-y-1">
            {unmet.map(row => <li key={JSON.stringify([row.shelterId, row.itemType])}>
              {cleanDisplayName(row.shelterName, 'Shelter')}: {formatItemCount(row.remainingRequirement, row.itemType)} still needed
            </li>)}
          </ul>
        </details>
      )}
      {flags.length > 0 && (
        <details className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm">
          <summary className="cursor-pointer font-medium">Shelter requirements to review</summary>
          <ul className="mt-2 space-y-1">
            {flags.map(row => <li key={JSON.stringify([row.shelterId, row.itemType])}>
              {cleanDisplayName(row.shelterName, 'Shelter')}: {cleanDisplayName(row.message, 'Review required.')}
            </li>)}
          </ul>
        </details>
      )}

      {/* ── Volunteer identity bar ── */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm px-5 py-4 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-center gap-3 flex-1">
          <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center shrink-0">
            <Users size={18} className="text-primary-700" />
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-800">Pickup opportunities</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-500 bg-yellow-50 border border-yellow-100 rounded-lg px-3 py-2">
          <Lightbulb size={14} className="text-yellow-500 shrink-0" />
          <span>Opportunities below are recommendations — claiming confirms your reservation.</span>
        </div>
      </div>

      {/* ── Summary cards ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
          <div className="p-2 bg-primary-50 rounded-lg shrink-0"><PackageOpen size={18} className="text-primary-600" /></div>
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">Opportunities</p>
            <p className="text-xl font-bold text-gray-800">{enriched.length}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
          <div className="p-2 bg-red-50 rounded-lg shrink-0">
            <span className="text-base leading-none">🔴</span>
          </div>
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">High Urgency</p>
            <p className="text-xl font-bold text-gray-800">{highUrgencyCount}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
          <div className="p-2 bg-blue-50 rounded-lg shrink-0"><PackageOpen size={18} className="text-blue-600" /></div>
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">Items Available</p>
            <p className="text-xl font-bold text-gray-800">{totalClaimable}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
          <div className="p-2 bg-green-50 rounded-lg shrink-0"><Users size={18} className="text-green-600" /></div>
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">{canClaim ? 'My Claims' : 'Claims'}</p>
            <p className="text-xl font-bold text-gray-800">
              {deliveries.length}
            </p>
          </div>
        </div>
      </div>

      {/* ── Filter bar ── */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1 max-w-xs">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search centre or shelter…"
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
        <select
          value={filterType}
          onChange={e => setFilterType(e.target.value)}
          className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white"
        >
          <option value="">All item types</option>
          {ITEM_TYPES.map(t => (
            <option key={t} value={t}>{ITEM_META[t].emoji} {t.charAt(0).toUpperCase() + t.slice(1)}</option>
          ))}
        </select>
        <select
          value={filterPriority}
          onChange={e => setFilterPriority(e.target.value)}
          className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white"
        >
          <option value="">All priorities</option>
          {PRIORITIES.map(p => (
            <option key={p} value={p}>{PRIORITY_META[p].icon} {PRIORITY_META[p].label}</option>
          ))}
        </select>
      </div>

      {/* ── Opportunity cards ── */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
          <Users size={40} className="mb-3 text-gray-300" />
          <p className="text-sm font-medium">No opportunities found</p>
          <p className="text-xs mt-1">
            {search || filterType || filterPriority ? 'Try adjusting your filters.' : 'No pickup opportunities available right now.'}
          </p>
        </div>
      ) : (
        <>
          <p className="text-xs text-gray-400">{filtered.length} opportunit{filtered.length !== 1 ? 'ies' : 'y'} available</p>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered
              .sort((a, b) => PRIORITIES.indexOf(a.shelter?.priority) - PRIORITIES.indexOf(b.shelter?.priority))
              .map(rec => {
                const slot      = JSON.stringify([rec.donationId, rec.shelterId])
                const priority  = rec.shelter?.priority || 'low'
                const pmeta     = PRIORITY_META[priority] || PRIORITY_META.low
                const imeta     = ITEM_META[rec.itemType] || ITEM_META.blanket
                const state     = claimState[slot] || {}
                const donation  = rec.donation
                const shelter   = rec.shelter

                return (
                  <div
                    key={slot}
                    className={`bg-white rounded-xl border shadow-sm overflow-hidden transition-shadow hover:shadow-md ${pmeta.border}`}
                  >
                    {/* Card header */}
                    <div className={`px-4 py-3 flex items-center justify-between ${pmeta.header}`}>
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${imeta.color}`}>
                        {imeta.emoji} {rec.itemType.charAt(0).toUpperCase() + rec.itemType.slice(1)}
                      </span>
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border ${pmeta.badge}`}>
                        {pmeta.icon} {pmeta.label} Priority
                      </span>
                    </div>

                    {/* Route */}
                    <div className="px-4 pt-4 pb-2">
                      <div className="flex items-start gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-gray-400 uppercase tracking-wide mb-0.5">From</p>
                          <p className="text-sm font-semibold text-gray-800 truncate">
                            {cleanDisplayName(donation?.centreName || rec.centreName, 'Collection Centre')}
                          </p>
                          {donation?.location && (
                            <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                              <MapPin size={11} /> {cleanDisplayName(donation.location, '')}
                            </p>
                          )}
                        </div>
                        <div className="flex flex-col items-center pt-4 shrink-0 px-1">
                          <ArrowRight size={16} className="text-gray-300" />
                        </div>
                        <div className="flex-1 min-w-0 text-right">
                          <p className="text-xs text-gray-400 uppercase tracking-wide mb-0.5">To</p>
                          <p className="text-sm font-semibold text-gray-800 truncate">
                            {cleanDisplayName(shelter?.name || rec.shelterName, 'Shelter')}
                          </p>
                          {shelter?.location && (
                            <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5 justify-end">
                              <MapPin size={11} /> {cleanDisplayName(shelter.location, '')}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Quantity badge */}
                    <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between">
                      <span className="text-xs text-gray-500">Quantity to deliver</span>
                      <span className="text-lg font-bold text-primary-700">
                        {rec.quantity} <span className="text-xs font-normal text-gray-400">{rec.quantity === 1 ? rec.itemType : `${rec.itemType}s`}</span>
                      </span>
                    </div>

                    {/* Claim section */}
                    <div className="px-4 pb-4 space-y-2">
                      {state.error && (
                        <div className="flex items-start gap-2 text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg p-2.5">
                          <AlertCircle size={14} className="mt-0.5 shrink-0" />
                          <span>{state.error}</span>
                        </div>
                      )}
                      {canClaim && (state.success ? (
                        <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2.5 font-medium">
                          <span>✓</span> Claimed successfully! Check My Deliveries.
                        </div>
                      ) : (
                        <button
                          onClick={() => handleClaim(rec, slot)}
                          disabled={state.loading}
                          className="w-full bg-primary-600 hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium py-2.5 rounded-lg transition-colors"
                        >
                          {state.loading ? (
                            <span className="flex items-center justify-center gap-2">
                              <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                              Claiming…
                            </span>
                          ) : 'Claim Pickup'}
                        </button>
                      ))}
                    </div>
                  </div>
                )
              })}
          </div>
        </>
      )}
    </div>
  )
}
