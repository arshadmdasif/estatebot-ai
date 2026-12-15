import React, { useEffect, useState } from 'react'
import { CheckCircle2, Info, Plus, Search, Trash2, Users, X, XCircle } from 'lucide-react'
import { QualificationBadge } from '../components/StatusBadge'
import { EmptyState, ErrorState, LoadingState } from '../components/States'
import { formatCurrency } from '../components/PropertyCard'
import { api } from '../services/api'
import type { Lead, LeadCreateInput, PipelineStage } from '../types'

const STAGES: PipelineStage[] = ['new', 'contacted', 'viewing_scheduled', 'closed', 'archived']

export function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const [qualFilter, setQualFilter] = useState('')
  const [stageFilter, setStageFilter] = useState('')
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null)

  const [createOpen, setCreateOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<LeadCreateInput>({
    full_name: '',
    email: '',
    phone: '',
    preferred_location: '',
    budget: undefined,
    property_type: 'apartment',
    bedrooms: 2,
    additional_requirements: '',
    source_channel: 'admin_manual',
  })

  const loadLeads = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.listLeads({
        search: search || undefined,
        qualification_status: qualFilter || undefined,
        pipeline_stage: stageFilter || undefined,
      })
      setLeads(res.items)
      if (selectedLead) {
        const refreshed = res.items.find((l) => l.id === selectedLead.id) || null
        setSelectedLead(refreshed)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load leads.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadLeads()
  }, [qualFilter, stageFilter])

  const handleStageChange = async (leadId: string, stage: PipelineStage) => {
    try {
      const updated = await api.updateLead(leadId, { pipeline_stage: stage })
      setLeads((prev) => prev.map((l) => (l.id === leadId ? updated : l)))
      if (selectedLead?.id === leadId) setSelectedLead(updated)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update lead stage.')
    }
  }

  const handleDelete = async (lead: Lead) => {
    if (!window.confirm(`Delete lead "${lead.full_name}"?`)) return
    try {
      await api.deleteLead(lead.id)
      if (selectedLead?.id === lead.id) setSelectedLead(null)
      await loadLeads()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete lead.')
    }
  }

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.createLead(form)
      setCreateOpen(false)
      setForm({
        full_name: '',
        email: '',
        phone: '',
        preferred_location: '',
        budget: undefined,
        property_type: 'apartment',
        bedrooms: 2,
        additional_requirements: '',
        source_channel: 'admin_manual',
      })
      await loadLeads()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create lead.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Leads & Rule-Based Qualification
          </h1>
          <p className="text-sm text-slate-500">
            Transparent 0–100 scoring across contactability, requirements, budget, and intent
            signals
          </p>
        </div>
        <button
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          Add Lead
        </button>
      </div>

      {/* Filters */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void loadLeads()
        }}
        className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-4"
      >
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, phone, location..."
            className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-emerald-500 focus:outline-none"
          />
        </div>
        <select
          value={qualFilter}
          onChange={(e) => setQualFilter(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
        >
          <option value="">All Qualifications</option>
          <option value="HOT">HOT (70–100)</option>
          <option value="WARM">WARM (40–69)</option>
          <option value="COLD">COLD (0–39)</option>
        </select>
        <div className="flex gap-2">
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          >
            <option value="">All Stages</option>
            {STAGES.map((st) => (
              <option key={st} value={st}>
                {st.replace('_', ' ')}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-xl bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800"
          >
            Search
          </button>
        </div>
      </form>

      {loading ? (
        <LoadingState message="Loading qualified leads..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadLeads} />
      ) : leads.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No leads found"
          description="Leads captured from chat conversations, the embeddable widget, or manual entry will appear here."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-8">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Requirements</th>
                    <th className="px-4 py-3">Score</th>
                    <th className="px-4 py-3">Tier</th>
                    <th className="px-4 py-3">Stage</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {leads.map((lead) => (
                    <tr
                      key={lead.id}
                      onClick={() => setSelectedLead(lead)}
                      className={`cursor-pointer transition ${
                        selectedLead?.id === lead.id ? 'bg-emerald-50/60' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-900">{lead.full_name}</div>
                        <div className="text-xs text-slate-500">
                          {lead.email || lead.phone || 'No contact'}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        <div>{lead.preferred_location || 'Flexible location'}</div>
                        <div className="text-slate-400">
                          {lead.budget ? formatCurrency(Number(lead.budget)) : 'No budget'}
                          {lead.property_type ? ` • ${lead.property_type}` : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-bold text-slate-900">
                        {lead.lead_score}/100
                      </td>
                      <td className="px-4 py-3.5">
                        <QualificationBadge status={lead.qualification_status} />
                      </td>
                      <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={lead.pipeline_stage}
                          onChange={(e) =>
                            void handleStageChange(lead.id, e.target.value as PipelineStage)
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium capitalize text-slate-700"
                        >
                          {STAGES.map((st) => (
                            <option key={st} value={st}>
                              {st.replace('_', ' ')}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td
                        className="px-4 py-3.5 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={() => void handleDelete(lead)}
                          title="Delete lead"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Transparent Score Breakdown Inspector */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4">
            {!selectedLead ? (
              <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                <Info className="h-8 w-8 text-slate-300" />
                <h3 className="mt-3 text-sm font-semibold text-slate-800">
                  Select a Lead to Inspect Scoring
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Click any row to view the exact rule-based score breakdown and requirements.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-start justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{selectedLead.full_name}</h3>
                    <p className="text-xs text-slate-500">
                      Captured via {selectedLead.source_channel} •{' '}
                      {new Date(selectedLead.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <QualificationBadge status={selectedLead.qualification_status} />
                </div>

                <div className="rounded-xl bg-slate-50 p-3 text-xs space-y-1.5">
                  <div>
                    <span className="font-semibold text-slate-700">Email:</span>{' '}
                    {selectedLead.email || '—'}
                  </div>
                  <div>
                    <span className="font-semibold text-slate-700">Phone:</span>{' '}
                    {selectedLead.phone || '—'}
                  </div>
                  <div>
                    <span className="font-semibold text-slate-700">Budget:</span>{' '}
                    {selectedLead.budget ? formatCurrency(Number(selectedLead.budget)) : '—'}
                  </div>
                  <div>
                    <span className="font-semibold text-slate-700">Requirements:</span>{' '}
                    {selectedLead.additional_requirements || '—'}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span>Rule-Based Score Breakdown</span>
                    <span className="text-emerald-700">{selectedLead.lead_score} / 100 pts</span>
                  </div>
                  <div className="mt-2.5 space-y-2">
                    {(selectedLead.score_breakdown?.rules || []).map((rule) => (
                      <div
                        key={rule.rule}
                        className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2 pr-2">
                          {rule.matched ? (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                          )}
                          <span className="text-slate-700">{rule.rule}</span>
                        </div>
                        <span className="shrink-0 font-semibold text-slate-900">
                          +{rule.points}/{rule.max_points}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create Lead Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">Add & Qualify New Lead</h2>
              <button
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateLead} className="mt-4 space-y-3">
              <input
                required
                placeholder="Full Name *"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="email"
                  placeholder="Email"
                  value={form.email || ''}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                />
                <input
                  placeholder="Phone"
                  value={form.phone || ''}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  placeholder="Preferred Location"
                  value={form.preferred_location || ''}
                  onChange={(e) => setForm({ ...form, preferred_location: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                />
                <input
                  type="number"
                  min="0"
                  placeholder="Budget (USD)"
                  value={form.budget ?? ''}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      budget: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={form.property_type || 'apartment'}
                  onChange={(e) => setForm({ ...form, property_type: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                >
                  <option value="apartment">Apartment</option>
                  <option value="villa">Villa</option>
                  <option value="penthouse">Penthouse</option>
                  <option value="townhouse">Townhouse</option>
                  <option value="duplex">Duplex</option>
                  <option value="studio">Studio</option>
                  <option value="commercial">Commercial</option>
                </select>
                <input
                  type="number"
                  min="0"
                  placeholder="Bedrooms"
                  value={form.bedrooms ?? ''}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      bedrooms: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <textarea
                rows={3}
                placeholder="Additional requirements..."
                value={form.additional_requirements || ''}
                onChange={(e) => setForm({ ...form, additional_requirements: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Create Lead'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
