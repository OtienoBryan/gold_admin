import { useState, useEffect, FormEvent } from 'react'
import { adminApiService, DeliveryLocation } from '../services/api'
import {
  Search,
  Plus,
  Edit,
  Trash2,
  MapPin,
  X
} from 'lucide-react'

interface LocationModalProps {
  title: string
  initialData?: DeliveryLocation | null
  onClose: () => void
  onSubmit: (data: { name: string; description?: string }) => Promise<void>
}

const LocationModal = ({ title, initialData, onClose, onSubmit }: LocationModalProps) => {
  const [name, setName] = useState(initialData?.name || '')
  const [description, setDescription] = useState(initialData?.description || '')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setFormError('Location name is required')
      return
    }
    try {
      setSaving(true)
      setFormError(null)
      await onSubmit({ name: name.trim(), description: description.trim() || undefined })
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save location')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-lg bg-white shadow-xl">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-4">
          {formError && (
            <div className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">{formError}</div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Location Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Westlands, Kilimani, Karen..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-wine focus:border-transparent"
              autoFocus
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional notes, e.g. delivery hours or coverage details..."
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-wine focus:border-transparent"
            />
          </div>
          <div className="flex justify-end gap-3 border-t pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="bg-wine text-white px-4 py-2 rounded-lg hover:bg-wine-light transition-colors disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Location'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

const DeliveryLocations = () => {
  const [locations, setLocations] = useState<DeliveryLocation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [editingLocation, setEditingLocation] = useState<DeliveryLocation | null>(null)
  const [deletingLocation, setDeletingLocation] = useState<DeliveryLocation | null>(null)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await adminApiService.getDeliveryLocations()
      setLocations(data)
    } catch (err) {
      console.error('Error loading delivery locations:', err)
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const filteredLocations = locations.filter(location =>
    location.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (location.description || '').toLowerCase().includes(searchQuery.toLowerCase())
  )

  const handleCreate = async (data: { name: string; description?: string }) => {
    const newLocation = await adminApiService.createDeliveryLocation(data)
    setLocations(prev => [...prev, newLocation].sort((a, b) => a.name.localeCompare(b.name)))
    setShowCreateModal(false)
  }

  const handleUpdate = async (data: { name: string; description?: string }) => {
    if (!editingLocation) return
    const updated = await adminApiService.updateDeliveryLocation(editingLocation.id, data)
    setLocations(prev => prev.map(loc => loc.id === editingLocation.id ? updated : loc))
    setEditingLocation(null)
  }

  const handleDelete = async () => {
    if (!deletingLocation) return
    try {
      await adminApiService.deleteDeliveryLocation(deletingLocation.id)
      setLocations(prev => prev.filter(loc => loc.id !== deletingLocation.id))
      setDeletingLocation(null)
    } catch (err) {
      console.error('Error deleting delivery location:', err)
      setError(err instanceof Error ? err.message : 'Failed to delete location')
      setDeletingLocation(null)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-wine mx-auto mb-4"></div>
          <h1 className="text-2xl font-bold text-wine mb-2">Loading Delivery Locations...</h1>
          <p>Please wait while we fetch the location data.</p>
        </div>
      </div>
    )
  }

  if (error && locations.length === 0) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-6xl mb-4">⚠️</div>
          <h1 className="text-2xl font-bold text-red-600 mb-2">Error Loading Delivery Locations</h1>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={loadData}
            className="bg-wine text-white px-6 py-2 rounded-lg hover:bg-wine-light transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Delivery Locations</h1>
              <p className="text-gray-600 mt-1">Manage the areas you deliver to</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-sm text-gray-500">
                {filteredLocations.length} locations found
              </div>
              <button
                onClick={() => setShowCreateModal(true)}
                className="bg-wine text-white px-4 py-2 rounded-lg hover:bg-wine-light transition-colors flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Add Location
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="p-6">
        {error && (
          <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
        )}

        {/* Search */}
        <div className="bg-white rounded-lg shadow-sm border mb-6 p-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Search Locations
          </label>
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              type="text"
              placeholder="Search by name or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-wine focus:border-transparent"
            />
          </div>
        </div>

        {/* Locations Table */}
        <div className="bg-white rounded-lg shadow-sm border">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Location
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Description
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Added
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredLocations.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-gray-500">
                      <MapPin className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                      <p className="text-lg font-medium">No delivery locations found</p>
                      <p className="text-sm">Add the areas you deliver to so customers know your coverage.</p>
                      <button
                        onClick={() => setShowCreateModal(true)}
                        className="mt-4 inline-flex items-center gap-2 rounded-lg bg-wine px-4 py-2 text-sm font-medium text-white hover:bg-wine-light transition-colors"
                      >
                        <Plus className="h-4 w-4" />
                        Add Location
                      </button>
                    </td>
                  </tr>
                ) : (
                  filteredLocations.map((location) => (
                    <tr key={location.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-10 w-10">
                            <div className="h-10 w-10 rounded-full bg-wine/10 flex items-center justify-center">
                              <MapPin className="h-5 w-5 text-wine" />
                            </div>
                          </div>
                          <div className="ml-4 text-sm font-medium text-gray-900">
                            {location.name}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        <span className="line-clamp-2 max-w-md">{location.description || '—'}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(location.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => setEditingLocation(location)}
                            className="text-blue-600 hover:text-blue-800 p-1 rounded"
                            title="Edit Location"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setDeletingLocation(location)}
                            className="text-red-600 hover:text-red-800 p-1 rounded"
                            title="Delete Location"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <LocationModal
          title="Add Delivery Location"
          onClose={() => setShowCreateModal(false)}
          onSubmit={handleCreate}
        />
      )}

      {/* Edit Modal */}
      {editingLocation && (
        <LocationModal
          title="Edit Delivery Location"
          initialData={editingLocation}
          onClose={() => setEditingLocation(null)}
          onSubmit={handleUpdate}
        />
      )}

      {/* Delete Confirmation */}
      {deletingLocation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-lg bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900">Delete Location</h3>
            <p className="mt-2 text-sm text-gray-600">
              Are you sure you want to delete <span className="font-medium">{deletingLocation.name}</span>? This cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setDeletingLocation(null)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default DeliveryLocations
