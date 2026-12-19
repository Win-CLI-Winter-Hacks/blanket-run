import { useEffect, useState } from 'react'
import { Plus, X, Search, Building2, AlertTriangle, CheckCircle, PackageOpen } from 'lucide-react'
import { apiMessage, getShelters, createShelter, editShelter } from '../services/api'
import { cleanDisplayName } from '../utils/display'

// ── Helpers ───────────────────────────────────────────────────────────────────
const PRIORITIES = ['high', 'medium', 'low']

const PRIORITY_META = {
  high:   { label: 'High',   badge: 'bg-red-100 text-red-700 border-red-200',       bar: 'bg-red-400',     icon: '🔴' },
  medium: { label: 'Medium', badge: 'bg-yellow-100 text-yellow-700 border-yellow-200', bar: 'bg-yellow-400', icon: '🟡' },
  low:    { label: 'Low',    badge: 'bg-green-100 text-green-700 border-green-200',  bar: 'bg-green-400',   icon: '🟢' },
}

function ProgressBar({ value, max, color }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 bg-gray-100 rounded-full h-1.5 overflow-hidden">
        <div className={`${color} h-1.5 rounded-full transition-all`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-gray-400 w-8 text-right shrink-0">{pct}%</span>
    </div>
  )
}

const empty = { name: '', location: '', requiredBlankets: '', requiredJackets: '', priority: 'high' }

// ── Component ─────────────────────────────────────────────────────────────────
export default function Shelters() {
  const [shelters,    setShelters]   = useState([])
  const [loading,     setLoading]    = useState(true)
  const [showForm,    setShowForm]   = useState(false)
  const [form,        setForm]       = useState(empty)
  const [editing,     setEditing]    = useState(null)
  const [loadError,   setLoadError]  = useState('')
  const [errors,      setErrors]     = useState({})
  const [formError,   setFormError]  = useState('')
  const [submitting,  setSubmitting] = useState(false)
  const [success,     setSuccess]    = useState(false)
  const [search,      setSearch]     = useState('')
  const [filterPriority, setFilterPriority] = useState('')

  const load = () => {
    setLoading(true)
    setLoadError('')
    getShelters()
      .then(data => setShelters(data))
      .catch(err => setLoadError(apiMessage(err, 'Could not load shelters.')))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  // ── Derived stats ────────────────────────────────────────────────────────────
  const highUrgency   = shelters.filter(s => s.priority === 'high').length
  const totalNeeded   = shelters.reduce((sum, s) => sum + (s.requiredBlankets || 0) + (s.requiredJackets || 0), 0)
  const totalFulfilled = shelters.reduce((sum, s) => sum + (s.fulfilledBlankets || 0) + (s.fulfilledJackets || 0), 0)
  const fullyMet      = shelters.filter(s => {
    const req = (s.requiredBlankets || 0) + (s.requiredJackets || 0)
    const ful = (s.fulfilledBlankets || 0) + (s.fulfilledJackets || 0)
    return req > 0 && ful >= req
  }).length

  // ── Filtering ────────────────────────────────────────────────────────────────
  const filtered = shelters.filter(s => {
    const q             = search.trim().toLowerCase()
    const matchSearch   = !q || cleanDisplayName(s.name, '').toLowerCase().includes(q) || cleanDisplayName(s.location, '').toLowerCase().includes(q)
    const matchPriority = !filterPriority || s.priority === filterPriority
    return matchSearch && matchPriority
  })

  // ── Form validation ──────────────────────────────────────────────────────────
  const validate = () => {
    const e = {}
    if (!form.name.trim())     e.name     = 'Shelter name is required.'
    if (!form.location.trim()) e.location = 'Location is required.'
    if (Number(form.requiredBlankets) < 0) e.requiredBlankets = 'Cannot be negative.'
    if (Number(form.requiredJackets)  < 0) e.requiredJackets  = 'Cannot be negative.'
    return e
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError('')
    setSuccess(false)
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setErrors({})
    setSubmitting(true)
    try {
      const data = {
        ...form,
        requiredBlankets: Number(form.requiredBlankets) || 0,
        requiredJackets:  Number(form.requiredJackets)  || 0,
      }
      if (editing) await editShelter(editing, data)
      else await createShelter(data)
      setSuccess(true)
      if (!editing) setForm(empty)
      setTimeout(() => setSuccess(false), 3000)
      load()
    } catch (err) {
      setFormError(apiMessage(err, 'Failed to register shelter. Please try again.'))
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
          <div className="p-2 bg-blue-50 rounded-lg shrink-0"><Building2 size={18} className="text-blue-600" /></div>
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">Total Shelters</p>
            <p className="text-xl font-bold text-gray-800">{shelters.length}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
          <div className="p-2 bg-red-50 rounded-lg shrink-0"><AlertTriangle size={18} className="text-red-500" /></div>
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">High Urgency</p>
            <p className="text-xl font-bold text-gray-800">{highUrgency}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
          <div className="p-2 bg-primary-50 rounded-lg shrink-0"><PackageOpen size={18} className="text-primary-600" /></div>
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">Items Needed</p>
            <p className="text-xl font-bold text-gray-800">{totalNeeded - totalFulfilled}</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 flex items-center gap-3">
          <div className="p-2 bg-green-50 rounded-lg shrink-0"><CheckCircle size={18} className="text-green-600" /></div>
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide">Fully Met</p>
            <p className="text-xl font-bold text-gray-800">{fullyMet}</p>
          </div>
        </div>
      </div>

      {/* ── Toolbar ── */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex gap-2 flex-1">
          <div className="relative flex-1 max-w-xs">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by name or location…"
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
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
        <button
          onClick={() => { setShowForm(v => !v); setEditing(null); setForm(empty); setErrors({}); setFormError(''); setSuccess(false) }}
          className="flex items-center justify-center gap-2 bg-primary-600 hover:bg-primary-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors shrink-0"
        >
          {showForm ? <X size={16} /> : <Plus size={16} />}
          {showForm ? 'Cancel' : 'Add Shelter'}
        </button>
      </div>

      {/* ── Register shelter form ── */}
      {loadError && <p role="alert" className="text-sm text-red-600">{loadError}</p>}
      {showForm && (
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="bg-primary-700 px-5 py-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">{editing ? 'Edit shelter' : 'Register New Shelter'}</h2>
            <button onClick={() => setShowForm(false)} className="text-primary-200 hover:text-white transition-colors">
              <X size={16} />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {formError && (
              <div className="bg-red-50 border border-red-200 text-red-600 text-sm rounded-lg px-4 py-2">{formError}</div>
            )}
            {success && (
              <div className="bg-green-50 border border-green-200 text-green-700 text-sm rounded-lg px-4 py-2">
                ✓ Shelter registered successfully!
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Name */}
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Shelter Name *</label>
                <input
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  className={inputClass('name')}
                  placeholder="e.g. Hope Shelter"
                />
                {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
              </div>

              {/* Location */}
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

              {/* Required Blankets */}
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Required Blankets 🧣</label>
                <input
                  type="number" min="0"
                  value={form.requiredBlankets}
                  onChange={e => setForm(f => ({ ...f, requiredBlankets: e.target.value }))}
                  className={inputClass('requiredBlankets')}
                  placeholder="0"
                />
                {errors.requiredBlankets && <p className="text-xs text-red-500 mt-1">{errors.requiredBlankets}</p>}
              </div>

              {/* Required Jackets */}
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Required Jackets 🧥</label>
                <input
                  type="number" min="0"
                  value={form.requiredJackets}
                  onChange={e => setForm(f => ({ ...f, requiredJackets: e.target.value }))}
                  className={inputClass('requiredJackets')}
                  placeholder="0"
                />
                {errors.requiredJackets && <p className="text-xs text-red-500 mt-1">{errors.requiredJackets}</p>}
              </div>
            </div>

            {/* Priority toggle */}
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-2">Priority *</label>
              <div className="flex gap-3">
                {PRIORITIES.map(p => {
                  const meta = PRIORITY_META[p]
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setForm(f => ({ ...f, priority: p }))}
                      className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg border text-sm font-medium transition-colors ${
                        form.priority === p
                          ? p === 'high'   ? 'bg-red-500 border-red-500 text-white'
                          : p === 'medium' ? 'bg-yellow-400 border-yellow-400 text-white'
                          :                  'bg-green-500 border-green-500 text-white'
                          : 'border-gray-200 text-gray-600 hover:border-gray-300'
                      }`}
                    >
                      {meta.icon} {meta.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white text-sm font-medium px-6 py-2 rounded-lg transition-colors"
              >
                {submitting ? 'Saving…' : 'Save Shelter'}
              </button>
              <button
                type="button"
                onClick={() => { setForm(empty); setErrors({}); setFormError('') }}
                hidden={Boolean(editing)}
                className="text-sm text-gray-500 hover:text-gray-700 transition-colors"
              >
                Reset
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Shelter cards ── */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="flex flex-col items-center gap-3 text-gray-400">
            <div className="w-7 h-7 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
            <span className="text-sm">Loading shelters…</span>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
          <Building2 size={40} className="mb-3 text-gray-300" />
          <p className="text-sm font-medium">No shelters found</p>
          <p className="text-xs mt-1">
            {search || filterPriority ? 'Try adjusting your filters.' : 'Register the first shelter using the button above.'}
          </p>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-400">{filtered.length} shelter{filtered.length !== 1 ? 's' : ''} found</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered
              .sort((a, b) => PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority))
              .map(s => {
                const meta          = PRIORITY_META[s.priority] || PRIORITY_META.low
                const totalReq      = (s.requiredBlankets || 0) + (s.requiredJackets || 0)
                const totalFul      = (s.fulfilledBlankets || 0) + (s.fulfilledJackets || 0)
                const overallPct    = totalReq > 0 ? Math.round((totalFul / totalReq) * 100) : 0
                const isFullyMet    = totalReq > 0 && totalFul >= totalReq
                const blanketRemain = Math.max(0, (s.requiredBlankets || 0) - (s.fulfilledBlankets || 0))
                const jacketRemain  = Math.max(0, (s.requiredJackets  || 0) - (s.fulfilledJackets  || 0))

                return (
                  <div
                    key={s.shelterId}
                    className={`bg-white rounded-xl border shadow-sm overflow-hidden transition-shadow hover:shadow-md ${
                      isFullyMet ? 'border-green-200' : s.priority === 'high' ? 'border-red-200' : 'border-gray-100'
                    }`}
                  >
                    {/* Card header */}
                    <div className={`px-4 py-3 flex items-start justify-between ${
                      isFullyMet ? 'bg-green-50' : s.priority === 'high' ? 'bg-red-50' : s.priority === 'medium' ? 'bg-yellow-50' : 'bg-gray-50'
                    }`}>
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-gray-800 truncate">{cleanDisplayName(s.name, 'Shelter')}</h3>
                        <p className="text-xs text-gray-500 mt-0.5">📍 {s.location}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0 ml-2">
                        <button type="button" className="text-xs font-medium text-primary-700" onClick={() => {
                          setEditing(s.shelterId)
                          setForm({ name: s.name, location: s.location, priority: s.priority,
                            requiredBlankets: String(s.requiredBlankets), requiredJackets: String(s.requiredJackets) })
                          setErrors({})
                          setFormError('')
                          setSuccess(false)
                          setShowForm(true)
                        }}>Edit</button>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium border capitalize ${meta.badge}`}>
                          {meta.icon} {meta.label}
                        </span>
                        {isFullyMet && (
                          <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700 border border-green-200">
                            ✓ Fulfilled
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Card body */}
                    <div className="px-4 py-4 space-y-3">
                      {/* Overall progress */}
                      <div>
                        <div className="flex justify-between text-xs text-gray-500 mb-1">
                          <span>Overall fulfilment</span>
                          <span className="font-semibold text-gray-700">{totalFul} / {totalReq}</span>
                        </div>
                        <ProgressBar
                          value={totalFul}
                          max={totalReq}
                          color={isFullyMet ? 'bg-green-500' : meta.bar}
                        />
                      </div>

                      {/* Blankets row */}
                      <div>
                        <div className="flex justify-between text-xs text-gray-500 mb-1">
                          <span>🧣 Blankets</span>
                          <span>{s.fulfilledBlankets || 0} / {s.requiredBlankets || 0}</span>
                        </div>
                        <ProgressBar value={s.fulfilledBlankets || 0} max={s.requiredBlankets || 0} color="bg-blue-400" />
                      </div>

                      {/* Jackets row */}
                      <div>
                        <div className="flex justify-between text-xs text-gray-500 mb-1">
                          <span>🧥 Jackets</span>
                          <span>{s.fulfilledJackets || 0} / {s.requiredJackets || 0}</span>
                        </div>
                        <ProgressBar value={s.fulfilledJackets || 0} max={s.requiredJackets || 0} color="bg-purple-400" />
                      </div>

                      {/* Remaining footer */}
                      {!isFullyMet && (blanketRemain > 0 || jacketRemain > 0) && (
                        <div className="pt-2 border-t border-gray-100 flex gap-3 text-xs">
                          {blanketRemain > 0 && (
                            <span className="text-blue-600 font-medium">🧣 {blanketRemain} needed</span>
                          )}
                          {jacketRemain > 0 && (
                            <span className="text-purple-600 font-medium">🧥 {jacketRemain} needed</span>
                          )}
                        </div>
                      )}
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
