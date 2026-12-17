import React, { useState, useEffect } from 'react'
import { Brand } from '../services/api'
import { X } from 'lucide-react'

interface BrandModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: Omit<Brand, 'id' | 'createdAt' | 'updatedAt'>) => void
  title: string
  initialData?: Brand
}

const BrandModal: React.FC<BrandModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  title,
  initialData
}) => {
  const [formData, setFormData] = useState({
    name: ''
  })

  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (initialData && isOpen) {
      console.log('🏷️ [BrandModal] Setting initial data for edit:', initialData)
      setFormData({
        name: initialData.name || ''
      })
    } else if (!initialData && isOpen) {
      console.log('🏷️ [BrandModal] Setting initial data for create')
      setFormData({
        name: ''
      })
    }
  }, [initialData, isOpen])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      console.log('🏷️ [BrandModal] Submitting form data:', formData)
      await onSubmit({ name: formData.name.trim() })
    } catch (error) {
      console.error('🏷️ [BrandModal] Error submitting form:', error)
      // You might want to show an error message to the user here
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-semibold text-gray-900">{title}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Brand Name *
            </label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-wine focus:border-transparent"
              placeholder="Enter brand name"
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-wine"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 text-sm font-medium text-white bg-wine border border-transparent rounded-md hover:bg-wine-light focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-wine disabled:opacity-50"
            >
              {loading ? 'Saving...' : (initialData ? 'Update Brand' : 'Create Brand')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default BrandModal
