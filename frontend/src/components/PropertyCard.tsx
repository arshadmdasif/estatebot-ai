import { Bath, BedDouble, Building2, Edit2, MapPin, Maximize2, Trash2 } from 'lucide-react'
import type { Property } from '../types'
import { AvailabilityBadge } from './StatusBadge'

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=900&q=80'

export function formatCurrency(price: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(price)
}

export function PropertyCard({
  property,
  compact = false,
  onEdit,
  onDelete,
}: {
  property: Property
  compact?: boolean
  onEdit?: (property: Property) => void
  onDelete?: (property: Property) => void
}) {
  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
      <div className={`relative w-full overflow-hidden bg-slate-100 ${compact ? 'h-36' : 'h-48'}`}>
        <img
          src={property.image_url || FALLBACK_IMAGE}
          alt={property.title}
          onError={(e) => {
            e.currentTarget.src = FALLBACK_IMAGE
          }}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex items-center gap-2">
          <AvailabilityBadge status={property.availability_status} />
          <span className="rounded-full bg-navy-900/80 px-2.5 py-0.5 text-xs font-medium capitalize text-white backdrop-blur-sm">
            {property.property_type}
          </span>
        </div>
        <div className="absolute bottom-3 right-3 rounded-lg bg-white/95 px-2.5 py-1 text-sm font-bold text-slate-900 shadow-sm backdrop-blur-sm">
          {formatCurrency(Number(property.price), property.currency)}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 text-base font-semibold text-slate-900">{property.title}</h3>
        </div>

        <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-500">
          <MapPin className="h-3.5 w-3.5 text-emerald-600" />
          {property.location}
        </p>

        {!compact && (
          <p className="mt-2.5 line-clamp-2 text-sm text-slate-600">{property.description}</p>
        )}

        <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-xs text-slate-600">
          <div className="flex items-center gap-1.5">
            <BedDouble className="h-3.5 w-3.5 text-slate-400" />
            <span>{property.bedrooms === 0 ? 'Studio' : `${property.bedrooms} Beds`}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Bath className="h-3.5 w-3.5 text-slate-400" />
            <span>{property.bathrooms} Baths</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Maximize2 className="h-3.5 w-3.5 text-slate-400" />
            <span>{property.area_sqft.toLocaleString()} sqft</span>
          </div>
        </div>

        {!compact && property.features && property.features.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {property.features.slice(0, 3).map((feat) => (
              <span
                key={feat}
                className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700"
              >
                <Building2 className="h-2.5 w-2.5" />
                {feat}
              </span>
            ))}
          </div>
        )}

        {(onEdit || onDelete) && (
          <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
            {onEdit && (
              <button
                onClick={() => onEdit(property)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Edit2 className="h-3.5 w-3.5" />
                Edit
              </button>
            )}
            {onDelete && (
              <button
                onClick={() => onDelete(property)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
