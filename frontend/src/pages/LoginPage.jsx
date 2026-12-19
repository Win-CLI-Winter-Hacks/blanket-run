import { useState } from 'react'
import { LayoutDashboard, Truck, ArrowLeft, ArrowRight, LogIn, Eye, EyeOff, CheckCircle } from 'lucide-react'

const ROLES = [
  {
    key:             'admin',
    title:           'Administrator',
    emoji:           '🛡️',
    icon:            LayoutDashboard,
    description:     'Manage donations, shelters, inventory and monitor all platform activity.',
    idLabel:         'Admin ID',
    idPlaceholder:   'e.g. ADMIN001',
    namePlaceholder: 'e.g. Ravi Sharma',
  },
  {
    key:             'volunteer',
    title:           'Volunteer',
    emoji:           '🚚',
    icon:            Truck,
    description:     'Browse pickup opportunities, claim deliveries and update delivery status.',
    idLabel:         'Volunteer ID',
    idPlaceholder:   'e.g. VOL001',
    namePlaceholder: 'e.g. Priya Patel',
  },
]

export default function LoginPage({ onLogin, onBack }) {
  const [step,         setStep]         = useState(1)
  const [selectedRole, setSelectedRole] = useState(null)
  const [name,         setName]         = useState('')
  const [userId,       setUserId]       = useState('')
  const [showId,       setShowId]       = useState(false)
  const [errors,       setErrors]       = useState({})

  const role = ROLES.find(r => r.key === selectedRole)

  const handleRoleSelect = (key) => { setSelectedRole(key); setErrors({}) }

  const handleNext = () => {
    if (!selectedRole) { setErrors({ role: 'Please select a role to continue.' }); return }
    setErrors({})
    setStep(2)
  }

  const handleLogin = (e) => {
    e.preventDefault()
    const errs = {}
    if (!name.trim())   errs.name   = 'Name is required.'
    if (!userId.trim()) errs.userId = `${role.idLabel} is required.`
    if (Object.keys(errs).length) { setErrors(errs); return }
    onLogin(selectedRole, { name: name.trim(), userId: userId.trim() })
  }

  const inputCls = (field) =>
    `w-full border rounded-xl px-4 py-3 text-sm font-sans text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all ${
      errors[field] ? 'border-red-300 bg-red-50' : 'border-gray-200 bg-white hover:border-gray-300'
    }`

  return (
    <div className="min-h-screen bg-gray-50 flex">

      {/* ── Left panel (decorative) ── */}
      <div className="hidden lg:flex flex-col justify-between w-[42%] bg-primary-600 p-12">
        {/* Logo */}
        <a href="#" onClick={onBack} className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
            <span className="text-white font-display font-extrabold text-sm">BR</span>
          </div>
          <span className="font-display font-extrabold text-white text-xl tracking-tight">
            Blanket<span className="text-primary-200">Run</span>
          </span>
        </a>

        {/* Centre copy */}
        <div>
          <p className="font-sans text-xs font-bold uppercase tracking-[0.18em] text-primary-300 mb-4">
            Making a difference
          </p>
          <h2 className="font-display text-4xl font-extrabold text-white leading-[1.1] tracking-tight mb-6">
            Warm homes.<br />Zero waste.<br />One platform.
          </h2>
          <p className="font-sans text-base text-primary-200 leading-relaxed mb-10">
            Connect donation centres, shelters and volunteers — every blanket tracked from collection to delivery.
          </p>

          {/* Trust points */}
          <div className="space-y-3">
            {['Real-time inventory tracking', 'Smart allocation engine', 'Conflict-free volunteer claims'].map(t => (
              <div key={t} className="flex items-center gap-3">
                <CheckCircle size={16} className="text-primary-300 shrink-0" />
                <span className="font-sans text-sm text-primary-100">{t}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Stats strip */}
        <div className="grid grid-cols-3 gap-4">
          {[['500+', 'Donations'], ['120+', 'Shelters'], ['300+', 'Volunteers']].map(([v, l]) => (
            <div key={l} className="bg-white/10 rounded-xl p-4 text-center">
              <p className="font-display text-2xl font-extrabold text-white">{v}</p>
              <p className="font-sans text-xs text-primary-200 mt-0.5">{l}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Right panel (form) ── */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">

        {/* Mobile logo */}
        <div className="lg:hidden flex items-center gap-2.5 mb-10">
          <div className="w-9 h-9 rounded-xl bg-primary-600 flex items-center justify-center">
            <span className="text-white font-display font-extrabold text-sm">BR</span>
          </div>
          <span className="font-display font-extrabold text-gray-900 text-xl tracking-tight">
            Blanket<span className="text-primary-600">Run</span>
          </span>
        </div>

        <div className="w-full max-w-md">

          {/* Step indicator */}
          <div className="flex items-center gap-3 mb-8">
            {['Select Role', 'Sign In'].map((label, i) => (
              <div key={label} className="flex items-center gap-2">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold font-sans transition-all ${
                  step > i + 1
                    ? 'bg-primary-600 text-white'
                    : step === i + 1
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-200 text-gray-400'
                }`}>
                  {step > i + 1 ? '✓' : i + 1}
                </div>
                <span className={`font-sans text-sm font-medium ${step === i + 1 ? 'text-gray-900' : 'text-gray-400'}`}>
                  {label}
                </span>
                {i < 1 && <div className={`w-10 h-px mx-1 ${step > 1 ? 'bg-primary-600' : 'bg-gray-200'}`} />}
              </div>
            ))}
          </div>

          {/* ── Step 1: Role selection ── */}
          {step === 1 && (
            <div>
              <h1 className="font-display text-3xl font-extrabold text-gray-900 tracking-tight mb-1">
                Choose your role
              </h1>
              <p className="font-sans text-sm text-gray-500 mb-8">
                Select how you'll be using Blanket Run today.
              </p>

              <div className="space-y-3 mb-6">
                {ROLES.map(({ key, title, emoji, icon: Icon, description }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleRoleSelect(key)}
                    className={`w-full rounded-2xl border-2 p-5 text-left transition-all duration-200 flex items-start gap-4 ${
                      selectedRole === key
                        ? 'border-primary-600 bg-primary-50'
                        : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 text-xl ${
                      selectedRole === key ? 'bg-primary-100' : 'bg-gray-100'
                    }`}>
                      {emoji}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-display text-sm font-bold text-gray-900">{title}</span>
                        {selectedRole === key && (
                          <span className="font-sans text-xs font-semibold text-primary-700 bg-primary-100 px-2.5 py-0.5 rounded-full">
                            Selected
                          </span>
                        )}
                      </div>
                      <p className="font-sans text-xs text-gray-500 leading-relaxed">{description}</p>
                    </div>
                  </button>
                ))}
              </div>

              {errors.role && (
                <p className="font-sans text-xs text-red-500 mb-4">{errors.role}</p>
              )}

              <button
                onClick={handleNext}
                className="w-full flex items-center justify-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-sans font-semibold text-sm py-3.5 rounded-xl transition-colors mb-4"
              >
                Continue <ArrowRight size={15} />
              </button>

              <button
                type="button"
                onClick={onBack}
                className="w-full flex items-center justify-center gap-1.5 font-sans text-sm text-gray-500 hover:text-gray-700 transition-colors py-2"
              >
                <ArrowLeft size={14} /> Back to Home
              </button>
            </div>
          )}

          {/* ── Step 2: Login form ── */}
          {step === 2 && role && (
            <form onSubmit={handleLogin}>
              <div className="flex items-center gap-3 mb-1">
                <button
                  type="button"
                  onClick={() => { setStep(1); setErrors({}) }}
                  className="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center text-gray-400 hover:text-gray-700 hover:border-gray-300 transition-colors shrink-0"
                >
                  <ArrowLeft size={15} />
                </button>
                <h1 className="font-display text-3xl font-extrabold text-gray-900 tracking-tight">
                  Sign in
                </h1>
                <span className="ml-auto font-sans text-xs font-semibold text-primary-700 bg-primary-100 px-3 py-1 rounded-full">
                  {role.title}
                </span>
              </div>
              <p className="font-sans text-sm text-gray-500 mb-8 ml-11">
                Enter your details to access the dashboard.
              </p>

              {/* Name */}
              <div className="mb-4">
                <label className="block font-sans text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">
                  Full Name
                </label>
                <input
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder={role.namePlaceholder}
                  className={inputCls('name')}
                />
                {errors.name && <p className="font-sans text-xs text-red-500 mt-1.5">{errors.name}</p>}
              </div>

              {/* ID */}
              <div className="mb-6">
                <label className="block font-sans text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">
                  {role.idLabel}
                </label>
                <div className="relative">
                  <input
                    type={showId ? 'text' : 'password'}
                    value={userId}
                    onChange={e => setUserId(e.target.value)}
                    placeholder={role.idPlaceholder}
                    className={`${inputCls('userId')} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowId(v => !v)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    {showId ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.userId && <p className="font-sans text-xs text-red-500 mt-1.5">{errors.userId}</p>}
              </div>

              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-sans font-semibold text-sm py-3.5 rounded-xl transition-colors"
              >
                <LogIn size={16} /> Sign In to Dashboard
              </button>

              <p className="font-sans text-center text-xs text-gray-400 mt-5">
                Hackathon MVP — any ID works for demo purposes.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
