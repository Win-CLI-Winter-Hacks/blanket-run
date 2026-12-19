import { useState } from 'react'
import { ArrowLeft, LogIn } from 'lucide-react'
import { finishSignIn, startSignIn } from '../services/auth'
import { apiMessage } from '../services/api'

export default function LoginPage({ onLogin, onBack }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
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
        return
      }
      await onLogin(result)
    } catch (err) {
      if (err.name === 'NotAuthorizedException') {
        setError(challenge ? 'The password setup session expired. Start again.' : 'Check your username and password.')
        if (challenge) setChallenge(null)
      } else {
        setError(apiMessage(err, err.message || 'Sign-in failed.'))
      }
      setPassword('')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="min-h-screen bg-primary-50 px-5 py-12 flex items-center justify-center">
      <div className="w-full max-w-md">
        <button type="button" onClick={onBack} className="mb-5 flex items-center gap-2 text-sm text-primary-700">
          <ArrowLeft size={16} /> Back to Blanket Run
        </button>
        <form onSubmit={submit} className="rounded-2xl bg-white p-8 border border-primary-100 shadow-sm space-y-5">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{challenge ? 'Set your password' : 'Sign in'}</h1>
            <p className="mt-2 text-sm text-gray-600">
              {challenge ? 'Use 12 or more characters, including an uppercase letter, a lowercase letter, a number and a symbol.' : 'Use the account provided by your team administrator.'}
            </p>
          </div>
          {!challenge && (
            <label className="block text-sm font-medium text-gray-700">
              Username
              <input required autoComplete="username" value={username} onChange={event => setUsername(event.target.value)}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
            </label>
          )}
          <label className="block text-sm font-medium text-gray-700">
            {challenge ? 'New password' : 'Password'}
            <input required type="password" autoComplete={challenge ? 'new-password' : 'current-password'}
              minLength={challenge ? 12 : undefined} value={password} onChange={event => setPassword(event.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2" />
          </label>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <button disabled={busy} className="w-full rounded-lg bg-primary-600 px-4 py-3 text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-50">
            <LogIn size={16} /> {busy ? 'Signing in…' : challenge ? 'Save password and sign in' : 'Sign in'}
          </button>
        </form>
      </div>
    </main>
  )
}
