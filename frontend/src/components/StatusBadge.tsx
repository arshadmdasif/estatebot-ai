import { Flame, Snowflake, Sun } from 'lucide-react'
import type { AvailabilityStatus, QualificationStatus } from '../types'

export function QualificationBadge({ status }: { status: QualificationStatus | string }) {
  const normalized = status.toUpperCase()
  if (normalized === 'HOT') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
        <Flame className="h-3 w-3" />
        HOT
      </span>
    )
  }
  if (normalized === 'WARM') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
        <Sun className="h-3 w-3" />
        WARM
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700">
      <Snowflake className="h-3 w-3" />
      COLD
    </span>
  )
}

export function AvailabilityBadge({ status }: { status: AvailabilityStatus | string }) {
  const styles: Record<string, string> = {
    available: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    reserved: 'border-amber-200 bg-amber-50 text-amber-700',
    under_offer: 'border-indigo-200 bg-indigo-50 text-indigo-700',
    sold: 'border-slate-200 bg-slate-100 text-slate-600',
  }
  const labels: Record<string, string> = {
    available: 'Available',
    reserved: 'Reserved',
    under_offer: 'Under Offer',
    sold: 'Sold',
  }
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
        styles[status] || styles.available
      }`}
    >
      {labels[status] || status}
    </span>
  )
}
