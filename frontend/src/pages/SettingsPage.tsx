import React, { useEffect, useState } from 'react'
import { Check, CheckCircle2, Code2, Copy, KeyRound, Server, Shield, XCircle } from 'lucide-react'
import { ErrorState, LoadingState } from '../components/States'
import { useAuth } from '../hooks/useAuth'
import { api } from '../services/api'
import type { SystemSettings } from '../types'

export function SettingsPage() {
  const { user, refreshUser } = useAuth()
  const [settings, setSettings] = useState<SystemSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [fullName, setFullName] = useState(user?.full_name || '')
  const [profileMsg, setProfileMsg] = useState<string | null>(null)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [passwordMsg, setPasswordMsg] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const loadSettings = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.getSettings()
      setSettings(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load system settings.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadSettings()
  }, [])

  useEffect(() => {
    if (user?.full_name) setFullName(user.full_name)
  }, [user])

  const frontendOrigin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173'
  const embedSnippet = `<script src="${frontendOrigin}/widget.js" data-widget-origin="${frontendOrigin}" defer></script>`

  const handleCopyEmbed = () => {
    void navigator.clipboard.writeText(embedSnippet)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setProfileMsg(null)
    try {
      await api.updateProfile(fullName)
      await refreshUser()
      setProfileMsg('Profile updated successfully.')
    } catch (err) {
      setProfileMsg(err instanceof Error ? err.message : 'Failed to update profile.')
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPasswordMsg(null)
    try {
      const res = await api.updatePassword(currentPassword, newPassword)
      setCurrentPassword('')
      setNewPassword('')
      setPasswordMsg(res.message)
    } catch (err) {
      setPasswordMsg(err instanceof Error ? err.message : 'Failed to update password.')
    }
  }

  if (loading) return <LoadingState message="Checking system & AI configuration..." />
  if (error || !settings) return <ErrorState message={error || 'No settings'} onRetry={loadSettings} />

  const statusRows = [
    { label: 'Groq LLM API Key', ok: settings.groq_configured, detail: settings.groq_configured ? `Active (${settings.groq_model})` : 'Missing GROQ_API_KEY in backend/.env' },
    { label: 'PostgreSQL Connection', ok: settings.database_connected, detail: settings.database_connected ? 'Connected' : 'Disconnected' },
    { label: 'pgvector Extension', ok: settings.pgvector_enabled, detail: settings.pgvector_enabled ? 'Enabled (Cosine HNSW)' : 'Not enabled' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Settings & Website Widget Embed
        </h1>
        <p className="text-sm text-slate-500">
          Environment diagnostics, embeddable website script, and admin account management
        </p>
      </div>

      {/* System Health & AI Status */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Server className="h-4 w-4 text-emerald-600" />
            <h2 className="text-base font-semibold text-slate-900">AI & Infrastructure Status</h2>
          </div>

          <div className="space-y-2.5">
            {statusRows.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-xs"
              >
                <div className="flex items-center gap-2 font-semibold text-slate-800">
                  {row.ok ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <XCircle className="h-4 w-4 text-amber-600" />
                  )}
                  {row.label}
                </div>
                <span className="text-slate-600">{row.detail}</span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
            <div className="rounded-xl border border-slate-200 p-3">
              <div className="text-slate-400">Embedding Model</div>
              <div className="mt-1 font-semibold text-slate-900">
                {settings.embedding_model} ({settings.embedding_dimension}d)
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 p-3">
              <div className="text-slate-400">Max Upload Size</div>
              <div className="mt-1 font-semibold text-slate-900">{settings.max_upload_size_mb} MB</div>
            </div>
          </div>
        </div>

        {/* Embeddable Widget Instructions */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Code2 className="h-4 w-4 text-emerald-600" />
            <h2 className="text-base font-semibold text-slate-900">Embeddable Website Chat Widget</h2>
          </div>
          <p className="text-xs leading-relaxed text-slate-600">
            Paste this single script tag before the closing <code className="font-mono">&lt;/body&gt;</code>{' '}
            tag on any client real estate website to mount the floating EstateBot AI assistant and lead
            capture drawer.
          </p>

          <div className="relative rounded-xl bg-navy-900 p-4 text-xs text-emerald-300 font-mono overflow-x-auto">
            <code>{embedSnippet}</code>
            <button
              type="button"
              onClick={handleCopyEmbed}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 font-sans text-xs font-semibold text-white hover:bg-slate-700"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied!' : 'Copy Embed Script'}
            </button>
          </div>

          <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
            Direct iframe URL: <code className="font-mono text-slate-900">{frontendOrigin}/widget</code>
          </div>
        </div>
      </div>

      {/* Admin Profile & Password */}
      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-emerald-600" />
            <h2 className="text-base font-semibold text-slate-900">Admin Profile</h2>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Email</label>
            <input
              disabled
              value={user?.email || ''}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-sm text-slate-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Display Name</label>
            <input
              required
              minLength={2}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>
          {profileMsg && <p className="text-xs font-medium text-emerald-700">{profileMsg}</p>}
          <button
            type="submit"
            className="rounded-xl bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800"
          >
            Update Profile
          </button>
        </form>

        <form
          onSubmit={handleChangePassword}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-emerald-600" />
            <h2 className="text-base font-semibold text-slate-900">Change Admin Password</h2>
          </div>
          <input
            type="password"
            required
            placeholder="Current Password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder="New Password (min 8 characters)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
          {passwordMsg && <p className="text-xs font-medium text-emerald-700">{passwordMsg}</p>}
          <button
            type="submit"
            className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Update Password
          </button>
        </form>
      </div>
    </div>
  )
}
