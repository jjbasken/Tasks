import { useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router'
import { useAuth } from '../hooks/useAuth.js'
import { useQuery } from '@tanstack/react-query'
import { useTRPC } from '../lib/trpc.js'

export function LoginPage() {
  const { login } = useAuth()
  const trpc = useTRPC()
  const { data: bootstrapData } = useQuery(trpc.auth.isBootstrap.queryOptions())
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const requireOnline = params.get('sync') === '1'
  const [username, setUsername] = useState('')
  const [passphrase, setPassphrase] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await login(username, passphrase, requireOnline)
      navigate('/tasks')
    } catch (err: any) {
      setError(err?.message ?? 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <div className="auth-logo-icon">⚡</div>
          <span className="auth-logo-name">Tasks</span>
        </div>
        <h1 className="auth-heading">Welcome back</h1>
        <p className="auth-sub">{requireOnline ? 'Sign in to sync' : 'Unlock your encrypted vault'}</p>
        {requireOnline ? (
          <p className="hint-text">Need your saved tasks without a connection? <Link to="/login">Return to regular sign-in</Link></p>
        ) : (
          <p className="hint-text">Your vault locks when this app closes. After signing in once, you can unlock saved data offline with your passphrase.</p>
        )}
        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label className="form-label">Username</label>
            <input className="form-input" value={username} onChange={e => setUsername(e.target.value)} required autoFocus />
          </div>
          <div className="form-field">
            <label className="form-label">Passphrase</label>
            <input className="form-input" type="password" value={passphrase} onChange={e => setPassphrase(e.target.value)} required />
          </div>
          {error && <div className="form-error">{error}</div>}
          <button className="btn-primary" type="submit" disabled={loading}>{loading ? 'Unlocking…' : 'Unlock vault'}</button>
        </form>
        <div className="auth-link-row">
          {bootstrapData?.bootstrap
            ? <Link to="/setup">Create your account</Link>
            : <Link to="/device-request">Add this device</Link>
          }
        </div>
        <div className="encrypt-badge">
          <div className="encrypt-dot" />
          End-to-end encrypted — keys never leave your device
        </div>
      </div>
    </div>
  )
}
