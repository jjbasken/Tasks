import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router'
import { useAuth } from '../hooks/useAuth.js'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTRPC } from '../lib/trpc.js'

export function RegisterPage() {
  const { register } = useAuth()
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const invalidateUsers = () => queryClient.invalidateQueries({ queryKey: trpc.users.list.queryKey() })
  const navigate = useNavigate()
  const location = useLocation()
  const isBootstrapSetup = location.pathname === '/setup'
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [passphrase, setPassphrase] = useState('')
  const [confirmPassphrase, setConfirmPassphrase] = useState('')
  const [isAdmin, setIsAdmin] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const { data: userList } = useQuery(trpc.users.list.queryOptions())
  const meQuery = useQuery(trpc.users.me.queryOptions())
  const setAdminMutation = useMutation(trpc.users.setAdmin.mutationOptions({
    onSettled: invalidateUsers,
  }))
  const revokeSessionsMutation = useMutation(trpc.users.revokeSessions.mutationOptions())

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (passphrase !== confirmPassphrase) { setError('Passphrases do not match'); return }
    setError(null)
    setSuccess(null)
    setLoading(true)
    try {
      await register(username, email, passphrase, isAdmin)
      if (isBootstrapSetup) { navigate('/login'); return }
      setSuccess(`Account created for ${username}`)
      setUsername('')
      setEmail('')
      setPassphrase('')
      setConfirmPassphrase('')
      setIsAdmin(false)
      invalidateUsers()
    } catch (err: any) {
      setError(err?.message ?? 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page" style={{ maxWidth: 700 }}>
      <div className="auth-card">
        <div className="auth-logo">
          <div className="auth-logo-icon">⚡</div>
          <span className="auth-logo-name">Tasks</span>
        </div>
        <h1 className="auth-heading">Create account</h1>
        <p className="auth-sub">Admin: create a new user account</p>
        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label className="form-label">Username</label>
            <input className="form-input" value={username} onChange={e => setUsername(e.target.value)} required autoFocus />
          </div>
          <div className="form-field">
            <label className="form-label">Email</label>
            <input className="form-input" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>
          <div className="form-field">
            <label className="form-label">Passphrase</label>
            <input className="form-input" type="password" value={passphrase} onChange={e => setPassphrase(e.target.value)} required />
          </div>
          <div className="form-field">
            <label className="form-label">Confirm passphrase</label>
            <input className="form-input" type="password" value={confirmPassphrase} onChange={e => setConfirmPassphrase(e.target.value)} required />
          </div>
          <div className="form-field" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <input
              id="is-admin-checkbox"
              type="checkbox"
              checked={isAdmin}
              onChange={e => setIsAdmin(e.target.checked)}
              style={{ width: 16, height: 16, cursor: 'pointer' }}
            />
            <label htmlFor="is-admin-checkbox" className="form-label" style={{ margin: 0, cursor: 'pointer' }}>
              Admin user
            </label>
          </div>
          {error && <div className="form-error">{error}</div>}
          {success && <div className="form-success">{success}</div>}
          <button className="btn-primary" type="submit" disabled={loading}>{loading ? 'Creating account…' : 'Create account'}</button>
        </form>
      </div>

      {userList && userList.length > 0 && (
        <div className="auth-card" style={{ marginTop: 24 }}>
          <h2 className="auth-heading" style={{ fontSize: 18 }}>All Users</h2>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                <th style={{ textAlign: 'left', padding: '8px 4px', color: 'var(--text-muted)', fontWeight: 500 }}>Username</th>
                <th style={{ textAlign: 'left', padding: '8px 4px', color: 'var(--text-muted)', fontWeight: 500 }}>Email</th>
                <th style={{ textAlign: 'left', padding: '8px 4px', color: 'var(--text-muted)', fontWeight: 500 }}>Role</th>
                <th style={{ textAlign: 'left', padding: '8px 4px', color: 'var(--text-muted)', fontWeight: 500 }}>Joined</th>
                <th style={{ textAlign: 'left', padding: '8px 4px', color: 'var(--text-muted)', fontWeight: 500 }}>Sessions</th>
              </tr>
            </thead>
            <tbody>
              {userList.map(user => {
                const isSelf = user.id === meQuery.data?.id
                return (
                  <tr key={user.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '8px 4px' }}>{user.username}</td>
                    <td style={{ padding: '8px 4px', color: 'var(--text-muted)' }}>{user.email}</td>
                    <td style={{ padding: '8px 4px' }}>
                      <button
                        onClick={() => setAdminMutation.mutate({ userId: user.id, isAdmin: !user.isAdmin })}
                        disabled={isSelf || setAdminMutation.isPending}
                        style={{
                          padding: '2px 10px',
                          borderRadius: 4,
                          border: '1px solid var(--border)',
                          background: user.isAdmin ? 'var(--primary)' : 'transparent',
                          color: user.isAdmin ? '#fff' : 'var(--text-muted)',
                          cursor: isSelf ? 'not-allowed' : 'pointer',
                          fontSize: 12,
                          opacity: isSelf ? 0.5 : 1,
                        }}
                        title={isSelf ? 'Cannot change your own role' : undefined}
                      >
                        {user.isAdmin ? 'Admin' : 'User'}
                      </button>
                    </td>
                    <td style={{ padding: '8px 4px', color: 'var(--text-muted)' }}>
                      {new Date(user.createdAt).toLocaleDateString()}
                    </td>
                    <td style={{ padding: '8px 4px' }}>
                      <button
                        onClick={() => {
                          if (window.confirm(`Revoke all sessions for ${user.username}? They will be signed out on every device and must log in again.`)) {
                            revokeSessionsMutation.mutate({ userId: user.id })
                          }
                        }}
                        disabled={revokeSessionsMutation.isPending}
                        style={{
                          padding: '2px 10px',
                          borderRadius: 4,
                          border: '1px solid var(--border)',
                          background: 'transparent',
                          color: 'var(--danger, #c0392b)',
                          cursor: 'pointer',
                          fontSize: 12,
                        }}
                        title="Sign this user out of all devices"
                      >
                        Revoke
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
