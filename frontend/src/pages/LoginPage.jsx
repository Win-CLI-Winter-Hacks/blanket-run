import { useState } from 'react'
import {
  ArrowLeft,
  LogIn,
  KeyRound,
  User,
  Lock,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  ShieldCheck,
  Sparkles,
  Truck,
  CheckCircle2,
} from 'lucide-react'
import { finishSignIn, startSignIn } from '../services/auth'
import { apiMessage } from '../services/api'

const PASSWORD_RULES = [
  { label: 'At least 12 characters', test: (v) => v.length >= 12 },
  { label: 'One uppercase letter', test: (v) => /[A-Z]/.test(v) },
  { label: 'One lowercase letter', test: (v) => /[a-z]/.test(v) },
  { label: 'One number', test: (v) => /\d/.test(v) },
  { label: 'One symbol', test: (v) => /[^A-Za-z0-9]/.test(v) },
]

const HIGHLIGHTS = [
  {
    icon: Sparkles,
    title: 'Priority-based recommendations',
    desc: 'Matches urgent shelter needs with available blankets and jackets.',
  },
  {
    icon: ShieldCheck,
    title: 'Atomic claim protection',
    desc: 'Transactional reservations prevent duplicate pickups and overselling.',
  },
  {
    icon: Truck,
    title: 'End-to-end delivery tracking',
    desc: 'Clear status updates from collection centre straight to shelter drop-off.',
  },
]

export default function LoginPage({ onLogin, onBack }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [challenge, setChallenge] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const result = challenge
        ? await finishSignIn(challenge, password)
        : await startSignIn(username.trim(), password)
      if (result.changePassword) {
        setChallenge(result.changePassword)
        setPassword('')
        setShowPassword(false)
        return
      }
      await onLogin(result)
    } catch (err) {
      if (err.name === 'NotAuthorizedException') {
        setError(
          challenge
            ? 'The password setup session expired. Please sign in again.'
            : 'Invalid username or password. Please try again.'
        )
        if (challenge) setChallenge(null)
      } else {
        setError(apiMessage(err, err.message || 'Sign-in failed.'))
      }
      setPassword('')
    } finally {
      setBusy(false)
    }
  }

  function resetChallenge() {
    setChallenge(null)
    setPassword('')
    setShowPassword(false)
    setError('')
  }

  return (
    <main className="min-h-screen bg-gray-50 flex flex-col lg:flex-row">
      {/* Left Brand Panel (desktop) */}
      <aside className="hidden lg:flex lg:w-[46%] xl:w-[48%] relative overflow-hidden bg-gradient-to-br from-primary-700 via-primary-600 to-primary-900 text-white p-12 xl:p-16 flex-col justify-between">
        {/* Soft decorative glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-primary-400/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -left-20 w-96 h-96 rounded-full bg-primary-900/50 blur-3xl"
        />

        {/* Brand */}
        <div className="relative flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-sm border border-white/25 flex items-center justify-center shrink-0">
            <span className="text-white font-display font-extrabold text-sm leading-none">BR</span>
          </div>
          <span className="font-display font-extrabold text-xl tracking-tight">
            Blanket<span className="text-primary-200">Run</span>
          </span>
        </div>

        {/* Mission + Highlights */}
        <div className="relative my-12 max-w-md">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-3.5 py-1 mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-primary-200 animate-pulse" />
            <span className="font-sans text-xs font-semibold text-primary-50">
              Winter Relief Coordination Platform
            </span>
          </div>

          <h2 className="font-display text-4xl font-extrabold leading-[1.1] tracking-tight mb-4">
            Warm homes.<br />
            Zero waste.
          </h2>
          <p className="font-sans text-base text-primary-100 leading-relaxed mb-10">
            Sign in to coordinate donations, monitor shelter urgency, review allocation recommendations, and manage volunteer pickups.
          </p>

          <div className="space-y-5">
            {HIGHLIGHTS.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon size={17} className="text-primary-100" />
                </div>
                <div>
                  <p className="font-display text-sm font-bold text-white">{title}</p>
                  <p className="font-sans text-xs text-primary-100/90 leading-relaxed mt-0.5">
                    {desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer note */}
        <p className="relative font-sans text-xs text-primary-100/80">
          Secured with Amazon Cognito · Invite-only role access
        </p>
      </aside>

      {/* Right Auth Panel */}
      <section className="flex-1 flex flex-col justify-center items-center px-5 py-10 sm:px-8 lg:px-12">
        <div className="w-full max-w-md">
          {/* Back button */}
          <button
            type="button"
            onClick={onBack}
            className="group mb-7 inline-flex items-center gap-2 font-sans text-sm font-medium text-gray-500 hover:text-primary-700 transition-colors"
          >
            <ArrowLeft
              size={16}
              className="transition-transform group-hover:-translate-x-0.5"
            />
            Back to Blanket Run
          </button>

          {/* Mobile Brand Mark */}
          <div className="flex lg:hidden items-center gap-2.5 mb-6">
            <div className="w-9 h-9 rounded-xl bg-primary-600 flex items-center justify-center shrink-0 shadow-sm shadow-primary-200">
              <span className="text-white font-display font-extrabold text-sm leading-none">BR</span>
            </div>
            <span className="font-display font-extrabold text-gray-900 text-lg tracking-tight">
              Blanket<span className="text-primary-600">Run</span>
            </span>
          </div>

          {/* Card */}
          <div className="rounded-2xl bg-white p-7 sm:p-9 border border-gray-200 shadow-xl shadow-gray-200/60">
            <div className="mb-7">
              <div className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-primary-50 border border-primary-100 text-primary-600 mb-4">
                {challenge ? <KeyRound size={20} /> : <LogIn size={20} />}
              </div>
              <h1 className="font-display text-2xl sm:text-[26px] font-extrabold text-gray-900 tracking-tight">
                {challenge ? 'Set your new password' : 'Welcome back'}
              </h1>
              <p className="mt-1.5 font-sans text-sm text-gray-500 leading-relaxed">
                {challenge
                  ? 'First-time sign-in requires updating your temporary password before continuing.'
                  : 'Sign in with the account provided by your team administrator.'}
              </p>
            </div>

            <form onSubmit={submit} className="space-y-5">
              {!challenge && (
                <div>
                  <label
                    htmlFor="login-username"
                    className="block font-sans text-sm font-semibold text-gray-700 mb-1.5"
                  >
                    Username
                  </label>
                  <div className="relative">
                    <User
                      size={16}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                    <input
                      id="login-username"
                      required
                      disabled={busy}
                      autoComplete="username"
                      placeholder="Enter your username"
                      value={username}
                      onChange={(event) => setUsername(event.target.value)}
                      className="w-full rounded-xl border border-gray-300 bg-white pl-10 pr-3.5 py-2.5 font-sans text-sm text-gray-900 placeholder:text-gray-400 transition-all focus:outline-none focus:border-primary-600 focus:ring-2 focus:ring-primary-500/20 disabled:bg-gray-50 disabled:text-gray-500"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="login-password"
                  className="block font-sans text-sm font-semibold text-gray-700 mb-1.5"
                >
                  {challenge ? 'New password' : 'Password'}
                </label>
                <div className="relative">
                  <Lock
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    id="login-password"
                    required
                    disabled={busy}
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={challenge ? 'new-password' : 'current-password'}
                    minLength={challenge ? 12 : undefined}
                    placeholder={
                      challenge ? 'Create a strong password' : 'Enter your password'
                    }
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="w-full rounded-xl border border-gray-300 bg-white pl-10 pr-11 py-2.5 font-sans text-sm text-gray-900 placeholder:text-gray-400 transition-all focus:outline-none focus:border-primary-600 focus:ring-2 focus:ring-primary-500/20 disabled:bg-gray-50 disabled:text-gray-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {challenge && (
                <div className="rounded-xl bg-gray-50 border border-gray-200 p-3.5">
                  <p className="font-sans text-xs font-semibold text-gray-700 mb-2">
                    Password requirements
                  </p>
                  <ul className="space-y-1.5">
                    {PASSWORD_RULES.map(({ label, test }) => {
                      const met = test(password)
                      return (
                        <li
                          key={label}
                          className={`flex items-center gap-2 font-sans text-xs transition-colors ${
                            met ? 'text-primary-700 font-medium' : 'text-gray-500'
                          }`}
                        >
                          {met ? (
                            <CheckCircle2 size={14} className="text-primary-600 shrink-0" />
                          ) : (
                            <span className="w-3.5 h-3.5 rounded-full border border-gray-300 shrink-0" />
                          )}
                          {label}
                        </li>
                      )
                    })}
                  </ul>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 px-3.5 py-3 text-sm text-red-700"
                >
                  <AlertCircle size={16} className="shrink-0 mt-0.5 text-red-500" />
                  <span className="font-sans text-xs sm:text-sm leading-snug">{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-primary-600 hover:bg-primary-700 active:bg-primary-800 px-4 py-3 font-sans text-sm font-bold text-white shadow-md shadow-primary-200 transition-all flex items-center justify-center gap-2 focus:outline-none focus:ring-2 focus:ring-primary-500/40 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {busy ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    {challenge ? 'Saving password…' : 'Signing in…'}
                  </>
                ) : (
                  <>
                    {challenge ? <KeyRound size={16} /> : <LogIn size={16} />}
                    {challenge ? 'Save password and sign in' : 'Sign in'}
                  </>
                )}
              </button>

              {challenge && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={resetChallenge}
                  className="w-full font-sans text-xs font-medium text-gray-500 hover:text-gray-800 transition-colors py-1"
                >
                  Cancel and return to sign in
                </button>
              )}
            </form>
          </div>

          <p className="mt-6 text-center font-sans text-xs text-gray-400">
            Session stays active for 30 minutes · Reloading clears your sign-in.
          </p>
        </div>
      </section>
    </main>
  )
}
