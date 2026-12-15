import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  Building2,
  Flame,
  MessageSquare,
  Snowflake,
  Sun,
  Users,
} from 'lucide-react'
import { QualificationBadge } from '../components/StatusBadge'
import { EmptyState, ErrorState, LoadingState } from '../components/States'
import { formatCurrency } from '../components/PropertyCard'
import { api } from '../services/api'
import type { DashboardOverview } from '../types'

export function DashboardOverviewPage() {
  const [data, setData] = useState<DashboardOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadOverview = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.dashboardOverview()
      setData(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard overview.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadOverview()
  }, [])

  if (loading) return <LoadingState message="Loading EstateBot AI overview..." />
  if (error || !data) return <ErrorState message={error || 'No data'} onRetry={loadOverview} />

  const totalQual =
    data.qualification_chart.hot +
    data.qualification_chart.warm +
    data.qualification_chart.cold
  const pct = (n: number) => (totalQual > 0 ? Math.round((n / totalQual) * 100) : 0)

  const kpis = [
    {
      label: 'Total Leads',
      value: data.total_leads,
      sub: `${data.hot_leads} Hot • ${data.warm_leads} Warm`,
      icon: Users,
      accent: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Hot Leads',
      value: data.hot_leads,
      sub: 'Score >= 70 (High intent)',
      icon: Flame,
      accent: 'bg-rose-50 text-rose-600',
    },
    {
      label: 'Warm Leads',
      value: data.warm_leads,
      sub: 'Score 40 – 69 (Comparing)',
      icon: Sun,
      accent: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Cold Leads',
      value: data.cold_leads,
      sub: 'Score < 40 (Early research)',
      icon: Snowflake,
      accent: 'bg-sky-50 text-sky-600',
    },
    {
      label: 'Properties',
      value: data.total_properties,
      sub: `${data.available_properties} currently available`,
      icon: Building2,
      accent: 'bg-navy-900 text-emerald-400',
    },
    {
      label: 'Conversations',
      value: data.total_conversations,
      sub: `${data.total_documents} RAG docs indexed`,
      icon: MessageSquare,
      accent: 'bg-indigo-50 text-indigo-600',
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard Overview</h1>
          <p className="text-sm text-slate-500">
            Real-time property inventory, RAG knowledge base, and rule-based lead qualification
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/dashboard/chat"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
          >
            <MessageSquare className="h-4 w-4" />
            Open AI Chat
          </Link>
        </div>
      </div>

      {!data.groq_configured && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <span className="font-semibold">GROQ_API_KEY is not configured.</span>{' '}
              <span className="text-amber-800">
                Property search and pgvector RAG retrieval are active, while live Groq LLM
                generation awaits your API key in <code className="font-mono">backend/.env</code>.
              </span>
            </div>
          </div>
          <Link
            to="/dashboard/settings"
            className="rounded-lg bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-200"
          >
            Check Settings
          </Link>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map((kpi) => {
          const Icon = kpi.icon
          return (
            <div
              key={kpi.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">{kpi.label}</span>
                <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${kpi.accent}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 text-2xl font-bold text-slate-900">{kpi.value}</div>
              <div className="mt-1 text-[11px] text-slate-500">{kpi.sub}</div>
            </div>
          )
        })}
      </div>

      {/* Lead Qualification Chart + Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Lead Qualification Chart</h2>
              <p className="text-xs text-slate-500">Transparent rule-based tier distribution</p>
            </div>
            <Link
              to="/dashboard/leads"
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:text-emerald-700"
            >
              View Leads <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-6 space-y-5">
            {[
              {
                label: 'HOT Leads (>= 70 pts)',
                count: data.qualification_chart.hot,
                percent: pct(data.qualification_chart.hot),
                barClass: 'bg-rose-500',
                badgeClass: 'text-rose-700 bg-rose-50',
              },
              {
                label: 'WARM Leads (40–69 pts)',
                count: data.qualification_chart.warm,
                percent: pct(data.qualification_chart.warm),
                barClass: 'bg-amber-500',
                badgeClass: 'text-amber-700 bg-amber-50',
              },
              {
                label: 'COLD Leads (< 40 pts)',
                count: data.qualification_chart.cold,
                percent: pct(data.qualification_chart.cold),
                barClass: 'bg-sky-500',
                badgeClass: 'text-sky-700 bg-sky-50',
              },
            ].map((row) => (
              <div key={row.label}>
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-slate-700">{row.label}</span>
                  <span className={`rounded-md px-2 py-0.5 font-semibold ${row.badgeClass}`}>
                    {row.count} ({row.percent}%)
                  </span>
                </div>
                <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${row.barClass}`}
                    style={{ width: `${row.percent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600">
            Scores are computed deterministically from contactability, property requirements,
            budget readiness, and purchase intent signals.
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-emerald-600" />
              <h2 className="text-base font-semibold text-slate-900">Recent Activity</h2>
            </div>
            <span className="text-xs text-slate-400">Latest system events</span>
          </div>

          {data.recent_activity.length === 0 ? (
            <div className="mt-6">
              <EmptyState
                title="No recent activity"
                description="Activity appears here as visitors chat, submit enquiries, or documents are indexed."
              />
            </div>
          ) : (
            <div className="mt-4 divide-y divide-slate-100">
              {data.recent_activity.map((item) => (
                <div key={item.id} className="flex items-start justify-between gap-4 py-3">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                      {item.type === 'lead' ? (
                        <Users className="h-4 w-4 text-emerald-600" />
                      ) : item.type === 'knowledge' ? (
                        <BookOpen className="h-4 w-4 text-indigo-600" />
                      ) : (
                        <MessageSquare className="h-4 w-4 text-sky-600" />
                      )}
                    </div>
                    <div>
                      <div className="text-sm font-medium text-slate-900">{item.title}</div>
                      <div className="text-xs text-slate-500">{item.description}</div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    {item.badge && (
                      <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                        {item.badge}
                      </span>
                    )}
                    <div className="mt-1 text-[11px] text-slate-400">
                      {new Date(item.timestamp).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Enquiries Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Recent Enquiries</h2>
            <p className="text-xs text-slate-500">Latest captured & automatically qualified leads</p>
          </div>
          <Link
            to="/dashboard/leads"
            className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
          >
            Manage all leads
          </Link>
        </div>

        {data.recent_enquiries.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No enquiries yet"
              description="Captured leads from the AI chat or embeddable widget will appear here."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3">Lead</th>
                  <th className="px-6 py-3">Requirement</th>
                  <th className="px-6 py-3">Budget</th>
                  <th className="px-6 py-3">Score</th>
                  <th className="px-6 py-3">Qualification</th>
                  <th className="px-6 py-3">Stage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.recent_enquiries.map((lead) => (
                  <tr key={lead.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5">
                      <div className="font-semibold text-slate-900">{lead.full_name}</div>
                      <div className="text-xs text-slate-500">
                        {lead.email || lead.phone || 'No contact info'}
                      </div>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-600">
                      <div>{lead.preferred_location || 'Any location'}</div>
                      <div className="text-slate-400 capitalize">
                        {lead.property_type || 'Any type'}
                        {lead.bedrooms !== null ? ` • ${lead.bedrooms} bd` : ''}
                      </div>
                    </td>
                    <td className="px-6 py-3.5 font-medium text-slate-900">
                      {lead.budget ? formatCurrency(Number(lead.budget)) : '—'}
                    </td>
                    <td className="px-6 py-3.5 font-semibold text-slate-800">
                      {lead.lead_score}/100
                    </td>
                    <td className="px-6 py-3.5">
                      <QualificationBadge status={lead.qualification_status} />
                    </td>
                    <td className="px-6 py-3.5">
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium capitalize text-slate-700">
                        {lead.pipeline_stage.replace('_', ' ')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
