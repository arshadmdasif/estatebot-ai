import React, { useEffect, useState } from 'react'
import { Building2, Plus, Search, X } from 'lucide-react'
import { PropertyCard } from '../components/PropertyCard'
import { EmptyState, ErrorState, LoadingState } from '../components/States'
import { api } from '../services/api'
import type { AvailabilityStatus, Property, PropertyCreateInput, PropertyType } from '../types'

const EMPTY_FORM: PropertyCreateInput = {
  title: '',
  description: '',
  property_type: 'apartment',
  location: '',
  price: 550000,
  currency: 'USD',
  bedrooms: 2,
  bathrooms: 2,
  area_sqft: 1200,
  availability_status: 'available',
  image_url: '',
  features: [],
}

export function PropertiesPage() {
  const [properties, setProperties] = useState<Property[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Property | null>(null)
  const [form, setForm] = useState<PropertyCreateInput>(EMPTY_FORM)
  const [featuresText, setFeaturesText] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const loadProperties = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.listProperties({
        search: search || undefined,
        property_type: typeFilter || undefined,
        availability_status: statusFilter || undefined,
      })
      setProperties(res.items)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load properties.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadProperties()
  }, [typeFilter, statusFilter])

  const openCreateModal = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setFeaturesText('')
    setFormError(null)
    setModalOpen(true)
  }

  const openEditModal = (prop: Property) => {
    setEditing(prop)
    setForm({
      title: prop.title,
      description: prop.description,
      property_type: prop.property_type,
      location: prop.location,
      price: Number(prop.price),
      currency: prop.currency,
      bedrooms: prop.bedrooms,
      bathrooms: Number(prop.bathrooms),
      area_sqft: prop.area_sqft,
      availability_status: prop.availability_status,
      image_url: prop.image_url || '',
      features: prop.features || [],
    })
    setFeaturesText((prop.features || []).join(', '))
    setFormError(null)
    setModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setFormError(null)
    const payload: PropertyCreateInput = {
      ...form,
      price: Number(form.price),
      bedrooms: Number(form.bedrooms),
      bathrooms: Number(form.bathrooms),
      area_sqft: Number(form.area_sqft),
      image_url: form.image_url?.trim() ? form.image_url.trim() : null,
      features: featuresText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    }

    try {
      if (editing) {
        await api.updateProperty(editing.id, payload)
      } else {
        await api.createProperty(payload)
      }
      setModalOpen(false)
      await loadProperties()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save property.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (prop: Property) => {
    if (!window.confirm(`Delete property "${prop.title}"?`)) return
    try {
      await api.deleteProperty(prop.id)
      await loadProperties()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete property.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Properties Management
          </h1>
          <p className="text-sm text-slate-500">
            Live database listings retrieved by EstateBot AI during customer chats
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          Add Property
        </button>
      </div>

      {/* Filters */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void loadProperties()
        }}
        className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-4"
      >
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, city, or description..."
            className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-emerald-500 focus:outline-none"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
        >
          <option value="">All Property Types</option>
          <option value="apartment">Apartment</option>
          <option value="villa">Villa</option>
          <option value="penthouse">Penthouse</option>
          <option value="townhouse">Townhouse</option>
          <option value="duplex">Duplex</option>
          <option value="studio">Studio</option>
          <option value="commercial">Commercial</option>
        </select>
        <div className="flex gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="available">Available</option>
            <option value="reserved">Reserved</option>
            <option value="under_offer">Under Offer</option>
            <option value="sold">Sold</option>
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
        <LoadingState message="Loading property inventory..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadProperties} />
      ) : properties.length === 0 ? (
        <EmptyState
          icon={<Building2 className="h-6 w-6" />}
          title="No properties match your filters"
          description="Try clearing your search filters or add a new property listing to the database."
          action={
            <button
              onClick={openCreateModal}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Add First Property
            </button>
          }
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {properties.map((prop) => (
            <PropertyCard
              key={prop.id}
              property={prop}
              onEdit={openEditModal}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-lg font-bold text-slate-900">
                {editing ? 'Edit Property Listing' : 'Add New Property'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                {formError}
              </div>
            )}

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Property Title *
                  </label>
                  <input
                    required
                    minLength={3}
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                    placeholder="e.g., Sunset Marina Waterfront Penthouse"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Property Type *
                  </label>
                  <select
                    value={form.property_type}
                    onChange={(e) =>
                      setForm({ ...form, property_type: e.target.value as PropertyType })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="apartment">Apartment</option>
                    <option value="villa">Villa</option>
                    <option value="penthouse">Penthouse</option>
                    <option value="townhouse">Townhouse</option>
                    <option value="duplex">Duplex</option>
                    <option value="studio">Studio</option>
                    <option value="commercial">Commercial</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Availability Status *
                  </label>
                  <select
                    value={form.availability_status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        availability_status: e.target.value as AvailabilityStatus,
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="available">Available</option>
                    <option value="reserved">Reserved</option>
                    <option value="under_offer">Under Offer</option>
                    <option value="sold">Sold</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">Location *</label>
                  <input
                    required
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                    placeholder="e.g., Downtown Miami, FL"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Price (USD) *
                  </label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">Bedrooms *</label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={form.bedrooms}
                    onChange={(e) => setForm({ ...form, bedrooms: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">Bathrooms *</label>
                  <input
                    required
                    type="number"
                    step="0.5"
                    min="0"
                    value={form.bathrooms}
                    onChange={(e) => setForm({ ...form, bathrooms: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Area (sqft) *
                  </label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={form.area_sqft}
                    onChange={(e) => setForm({ ...form, area_sqft: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">Image URL</label>
                  <input
                    type="url"
                    value={form.image_url || ''}
                    onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                    placeholder="https://..."
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Features (comma-separated)
                  </label>
                  <input
                    value={featuresText}
                    onChange={(e) => setFeaturesText(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                    placeholder="Ocean View, Private Pool, EV Charging"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Description *
                  </label>
                  <textarea
                    required
                    minLength={10}
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Property'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
