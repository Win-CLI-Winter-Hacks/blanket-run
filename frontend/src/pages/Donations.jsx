import { useEffect, useState } from 'react'
import { Plus, X, Search, PackageOpen, Warehouse, Clock, SlidersHorizontal } from 'lucide-react'
import { apiMessage, getDonations, createDonation, editDonation } from '../services/api'
import { cleanDisplayName } from '../utils/display'

// ── Mock data ─────────────────────────────────────────────────────────────────
// ── Helpers ───────────────────────────────────────────────────────────────────
const ITEM_TYPES = ['blanket', 'jacket']

const ITEM_META = {
  blanket: { emoji: '🧣', color: 'bg-blue-50 text-blue-700 border-blue-100' },
  jacket:  { emoji: '🧥', color: 'bg-purple-50 text-purple-700 border-purple-100' },
}

function StockBar({ available, total }) {
  const pct = total > 0 ? Math.round((available / total) * 100) : 0
  const color = pct > 60 ? 'bg-primary-500' : pct > 30 ? 'bg-yellow-400' : 'bg-red-400'
  return (
    <div className="flex items-center gap-2 min-w-[80px]">
      <div className="flex-1 bg-gray-100 rounded-full h-1.5 overflow-hidden">
        <div className={`${color} h-1.5 rounded-full`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-gray-400 w-8 text-right">{pct}%</span>
    </div>
  )
}

const empty = { centreId: '', centreName: '', itemType: 'blanket', quantity: '', location: '' }

// ── Component ─────────────────────────────────────────────────────────────────
export default function Donations() {
  const [donations,   setDonations]   = useState([])
  const [loading,     setLoading]     = useState(true)
  const [showForm,    setShowForm]    = useState(false)
  const [form,        setForm]        = useState(empty)
  const [editing,     setEditing]     = useState(null)
  const [loadError,   setLoadError]   = useState('')
  const [errors,      setErrors]      = useState({})
  const [formError,   setFormError]   = useState('')
  const [submitting,  setSubmitting]  = useState(false)
  const [success,     setSuccess]     = useState(false)
  const [filterType,  setFilterType]  = useState('')
  const [search,      setSearch]      = useState('')

  const load = () => {
    setLoading(true)
    setLoadError('')
    getDonations()
      .then(data => setDonations(data))
      .catch(err => setLoadError(apiMessage(err, 'Could not load donations.')))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  // ── Derived stats ────────────────────────────────────────────────────────────
  const totalItems     = donations.reduce((s, d) => s + (d.totalQuantity     || 0), 0)
  const totalAvailable = donations.reduce((s, d) => s + (d.availableQuantity || 0), 0)
  const totalReserved  = donations.reduce((s, d) => s + (d.reservedQuantity  || 0), 0)
  const blanketCount   = donations.filter(d => d.itemType === 'blanket').length
  const jacketCount    = donations.filter(d => d.itemType === 'jacket').length

  // ── Filtering ────────────────────────────────────────────────────────────────
  const filtered = donations.filter(d => {
    const q           = search.trim().toLowerCase()
    const matchType   = !filterType || d.itemType === filterType
    const matchSearch = !q || cleanDisplayName(d.centreName, '').toLowerCase().includes(q) || cleanDisplayName(d.location, '').toLowerCase().includes(q)
    return matchType && matchSearch
  })

  // ── Form validation ──────────────────────────────────────────────────────────
  const validate = () => {
    const e = {}
    if (!form.centreId.trim()) e.centreId = 'Centre ID is required.'
    if (!form.centreName.trim()) e.centreName = 'Centre name is required.'
    if (!form.location.trim())   e.location   = 'Location is required.'
    if (!form.quantity)          e.quantity   = 'Quantity is required.'
    else if (Number(form.quantity) <= 0) e.quantity = 'Must be greater than 0.'
    return e
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError('')
    setSuccess(false)
    const e2 = validate()
    if (Object.keys(e2).length) { setErrors(e2); return }
    setErrors({})
    setSubmitting(true)
    try {
      const data = { ...form, quantity: Number(form.quantity) }
      if (editing) await editDonation(editing, data)
      else await createDonation(data)
      setSuccess(true)
      if (!editing) setForm(empty)
      setTimeout(() => setSuccess(false), 3000)
      load()
    } catch (err) {
      setFormError(apiMessage(err, 'Failed to create donation. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  const inputClass = (field) =>
    `w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 transition-colors ${
      errors[field] ? 'border-red-300 bg-red-50' : 'border-gray-200 bg-white hover:border-gray-300'
    }`

  return (
    <div className="p-4 sm:p-6 space-y-5">

      {/* ── Summary cards ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
          <div className="p-2 bg-primary-50 rounded-lg"><PackageOpen size={18} className="text-primary-600" /></div>
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">Total Items</p>
            <p className="text-xl font-bold text-gray-800">{totalItems}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
          <div className="p-2 bg-blue-50 rounded-lg"><Warehouse size={18} className="text-blue-600" /></div>
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">Available</p>
            <p className="text-xl font-bold text-gray-800">{totalAvailable}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
          <div className="p-2 bg-yellow-50 rounded-lg"><Clock size={18} className="text-yellow-600" /></div>
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">Reserved</p>
            <p className="text-xl font-bold text-gray-800">{totalReserved}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
          <div className="p-2 bg-purple-50 rounded-lg"><SlidersHorizontal size={18} className="text-purple-600" /></div>
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">Centres</p>
            <p className="text-xl font-bold text-gray-800">{donations.length}</p>
          </div>
        </div>
      </div>

      {/* ── Item type pills ── */}
      <div className="flex gap-3">
        <div className="bg-blue-50 border border-blue-100 rounded-lg px-4 py-2 text-sm text-blue-700 font-medium">
          🧣 Blankets — <span className="font-bold">{blanketCount}</span> records
        </div>
        <div className="bg-purple-50 border border-purple-100 rounded-lg px-4 py-2 text-sm text-purple-700 font-medium">
          🧥 Jackets — <span className="font-bold">{jacketCount}</span> records
        </div>
      </div>

      {/* ── Toolbar ── */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex gap-2 flex-1">
          {/* Search */}
          <div className="relative flex-1 max-w-xs">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by centre or location…"
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
          {/* Type filter */}
          <select
            value={filterType}
            onChange={e => setFilterType(e.target.value)}
            className="text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white"
          >
            <option value="">All types</option>
            {ITEM_TYPES.map(t => <option key={t} value={t} className="capitalize">{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
          </select>
        </div>
        <button
          onClick={() => { setShowForm(v => !v); setEditing(null); setForm(empty); setErrors({}); setFormError(''); setSuccess(false) }}
          className="flex items-center justify-center gap-2 bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors shrink-0"
        >
          {showForm ? <X size={16} /> : <Plus size={16} />}
          {showForm ? 'Cancel' : 'Add Donation'}
        </button>
      </div>

      {/* ── Add donation form ── */}
      {loadError && <p role="alert" className="text-sm text-red-600">{loadError}</p>}
      {showForm && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="bg-primary-700 px-5 py-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">{editing ? 'Edit donation' : 'Register New Donation'}</h2>
            <button onClick={() => setShowForm(false)} className="text-primary-200 hover:text-white transition-colors">
              <X size={16} />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {formError && (
              <div className="bg-red-50 border border-red-200 text-red-600 text-sm rounded-lg px-4 py-2">
                {formError}
              </div>
            )}
            {success && (
              <div className="bg-green-50 border border-green-200 text-green-700 text-sm rounded-lg px-4 py-2">
                ✓ Donation saved successfully!
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="centreId" className="block text-xs font-medium text-gray-600 mb-1">Centre ID *</label>
                <input
                  id="centreId"
                  value={form.centreId}
                  onChange={e => setForm(f => ({ ...f, centreId: e.target.value }))}
                  className={inputClass('centreId')}
                  placeholder="e.g. centre-1"
                  maxLength={128}
                />
                {errors.centreId && <p className="text-xs text-red-500 mt-1">{errors.centreId}</p>}
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Collection Centre *</label>
                <input
                  value={form.centreName}
                  onChange={e => setForm(f => ({ ...f, centreName: e.target.value }))}
                  className={inputClass('centreName')}
                  placeholder="e.g. Vadodara Collection Centre"
                />
                {errors.centreName && <p className="text-xs text-red-500 mt-1">{errors.centreName}</p>}
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Location *</label>
                <input
                  value={form.location}
                  onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
                  className={inputClass('location')}
                  placeholder="e.g. Vadodara"
                />
                {errors.location && <p className="text-xs text-red-500 mt-1">{errors.location}</p>}
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Item Type *</label>
                <div className="flex gap-3">
                  {ITEM_TYPES.map(t => (
                    <button
                      key={t}
                      type="button"
                      disabled={Boolean(editing)}
                      onClick={() => setForm(f => ({ ...f, itemType: t }))}
                      className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg border text-sm font-medium transition-colors ${
                        form.itemType === t
                          ? 'bg-primary-600 border-primary-600 text-white'
                          : 'border-gray-200 text-gray-600 hover:border-primary-400'
                      }`}
                    >
                      {ITEM_META[t].emoji} {t.charAt(0).toUpperCase() + t.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Quantity *</label>
                <input
                  type="number"
                  min="1"
                  value={form.quantity}
                  onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))}
                  className={inputClass('quantity')}
                  placeholder="e.g. 100"
                />
                {errors.quantity && <p className="text-xs text-red-500 mt-1">{errors.quantity}</p>}
              </div>
            </div>
            <div className="flex items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white text-sm font-medium px-6 py-2 rounded-lg transition-colors"
              >
                {submitting ? 'Saving…' : 'Save Donation'}
              </button>
              <button
                type="button"
                hidden={Boolean(editing)}
                onClick={() => { setForm(empty); setErrors({}); setFormError('') }}
                className="text-sm text-gray-500 hover:text-gray-700 transition-colors"
              >
                Reset
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Inventory table ── */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-700">Donation Inventory</h2>
          {filtered.length > 0 && (
            <span className="text-xs text-gray-400">{filtered.length} record{filtered.length !== 1 ? 's' : ''}</span>
          )}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="flex flex-col items-center gap-3 text-gray-400">
              <div className="w-7 h-7 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
              <span className="text-sm">Loading donations…</span>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <PackageOpen size={40} className="mb-3 text-gray-300" />
            <p className="text-sm font-medium">No donations found</p>
            <p className="text-xs mt-1">
              {search || filterType ? 'Try adjusting your filters.' : 'Add the first donation using the button above.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-left text-xs text-gray-500 uppercase tracking-wide">
                  <th className="px-5 py-3 font-medium">Collection Centre</th>
                  <th className="px-5 py-3 font-medium">Item Type</th>
                  <th className="px-5 py-3 font-medium">Total</th>
                  <th className="px-5 py-3 font-medium">Available</th>
                  <th className="px-5 py-3 font-medium">Reserved</th>
                  <th className="px-5 py-3 font-medium">Stock Level</th>
                  <th className="px-5 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((d, i) => {
                  const meta = ITEM_META[d.itemType] || ITEM_META.blanket
                  return (
                    <tr key={d.donationId || i} className="hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-gray-800">{cleanDisplayName(d.centreName, 'Collection Centre')}</p>
                        {d.location && <p className="text-xs text-gray-400 mt-0.5">{cleanDisplayName(d.location, '')}</p>}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${meta.color}`}>
                          {meta.emoji} {d.itemType.charAt(0).toUpperCase() + d.itemType.slice(1)}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-gray-700">{d.totalQuantity}</td>
                      <td className="px-5 py-3.5">
                        <span className="font-semibold text-primary-700">{d.availableQuantity}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        {d.reservedQuantity > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-yellow-50 text-yellow-700 rounded-full text-xs font-medium border border-yellow-100">
                            <Clock size={11} /> {d.reservedQuantity}
                          </span>
                        ) : (
                          <span className="text-gray-400">0</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 w-36">
                        <StockBar available={d.availableQuantity} total={d.totalQuantity} />
                      </td>
                      <td className="px-5 py-3.5">
                        <button type="button" className="text-primary-700 font-medium" onClick={() => {
                          setEditing(d.donationId)
                          setForm({ centreId: d.centreId, centreName: d.centreName, itemType: d.itemType,
                            quantity: String(d.totalQuantity), location: d.location })
                          setErrors({})
                          setFormError('')
                          setSuccess(false)
                          setShowForm(true)
                        }}>Edit</button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
