import React, { useState, useEffect, useMemo } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { adminApiService, Category, SubCategory } from '../services/api'
import {
  Plus, Edit, Trash2, Search, Save, X, ChevronLeft, Layers,
  CheckCircle2, XCircle, Car,
} from 'lucide-react'

const Models: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const makeIdParam = searchParams.get('makeId')

  const [categories, setCategories] = useState<Category[]>([])
  const [subcategories, setSubcategories] = useState<SubCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedMakeId, setSelectedMakeId] = useState<string>(makeIdParam || 'all')
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all')
  const [showForm, setShowForm] = useState(false)
  const [editingModel, setEditingModel] = useState<SubCategory | null>(null)
  const [formData, setFormData] = useState({ name: '', description: '', isActive: true, categoryId: makeIdParam || '' })

  useEffect(() => { loadData() }, [])

  useEffect(() => {
    if (makeIdParam) {
      setSelectedMakeId(makeIdParam)
      setFormData(prev => ({ ...prev, categoryId: makeIdParam }))
    }
  }, [makeIdParam])

  const loadData = async () => {
    try {
      setLoading(true)
      const [catsData, subsData] = await Promise.all([
        adminApiService.getCategories(),
        adminApiService.getSubCategories(),
      ])
      setCategories(catsData)
      setSubcategories(subsData)
    } catch (err) {
      console.error('Error loading data:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleMakeChange = (makeId: string) => {
    setSelectedMakeId(makeId)
    if (makeId !== 'all') {
      setSearchParams({ makeId })
      setFormData(prev => ({ ...prev, categoryId: makeId }))
    } else {
      setSearchParams({})
      setFormData(prev => ({ ...prev, categoryId: '' }))
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target
    const checked = (e.target as HTMLInputElement).checked
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const payload = { ...formData, categoryId: parseInt(formData.categoryId) }
      if (editingModel) {
        await adminApiService.updateSubCategory(editingModel.id, payload)
      } else {
        await adminApiService.createSubCategory(payload)
      }
      resetForm()
      loadData()
    } catch (err) {
      console.error('Error saving model:', err)
    }
  }

  const resetForm = () => {
    setFormData({ name: '', description: '', isActive: true, categoryId: selectedMakeId !== 'all' ? selectedMakeId : '' })
    setEditingModel(null)
    setShowForm(false)
  }

  const handleEdit = (model: SubCategory) => {
    setEditingModel(model)
    setFormData({
      name: model.name,
      description: model.description || '',
      isActive: model.isActive,
      categoryId: model.categoryId.toString(),
    })
    setShowForm(true)
  }

  const handleDelete = async (id: number) => {
    if (confirm('Delete this model?')) {
      try {
        await adminApiService.deleteSubCategory(id)
        loadData()
      } catch (err) {
        console.error('Error deleting model:', err)
      }
    }
  }

  const handleToggleStatus = async (id: number) => {
    try {
      await adminApiService.toggleSubCategoryStatus(id)
      loadData()
    } catch (err) {
      console.error('Error toggling status:', err)
    }
  }

  const getMakeName = (categoryId: number) =>
    categories.find(c => c.id === categoryId)?.name || '—'

  const filtered = useMemo(() => {
    return subcategories.filter(sub => {
      const matchesMake = selectedMakeId === 'all' || sub.categoryId.toString() === selectedMakeId
      const matchesSearch =
        sub.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (sub.description || '').toLowerCase().includes(searchTerm.toLowerCase())
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && sub.isActive) ||
        (statusFilter === 'inactive' && !sub.isActive)
      return matchesMake && matchesSearch && matchesStatus
    })
  }, [subcategories, selectedMakeId, searchTerm, statusFilter])

  const selectedMake = categories.find(c => c.id.toString() === selectedMakeId)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500" />
      </div>
    )
  }

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link to="/categories" className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors">
              <ChevronLeft className="h-4 w-4" />
            </Link>
            <div className="p-2 rounded-lg bg-purple-600 text-white">
              <Layers className="h-5 w-5" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">
              {selectedMake ? `${selectedMake.name} — Models` : 'All Models'}
            </h1>
          </div>
          <p className="text-sm text-gray-500 ml-16">
            {filtered.length} model{filtered.length !== 1 ? 's' : ''}
            {selectedMake ? ` under ${selectedMake.name}` : ' across all makes'}
          </p>
        </div>
        <button
          onClick={() => { resetForm(); setShowForm(true) }}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-semibold text-sm shadow transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Model
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Make selector */}
        <div className="relative">
          <Car className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <select
            value={selectedMakeId}
            onChange={e => handleMakeChange(e.target.value)}
            className="pl-9 pr-8 py-2.5 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent appearance-none"
          >
            <option value="all">All Makes</option>
            {categories.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>

        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search models..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          />
        </div>

        {/* Status filter */}
        <div className="flex gap-2">
          {(['all', 'active', 'inactive'] as const).map(f => (
            <button
              key={f}
              onClick={() => setStatusFilter(f)}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold capitalize transition-colors ${
                statusFilter === f
                  ? f === 'all' ? 'bg-gray-900 text-white' : f === 'active' ? 'bg-green-600 text-white' : 'bg-red-500 text-white'
                  : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-5">
        {/* Table */}
        <div className="flex-1 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="px-5 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Model</th>
                {selectedMakeId === 'all' && (
                  <th className="px-5 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Make</th>
                )}
                <th className="px-5 py-3.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-5 py-3.5 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={selectedMakeId === 'all' ? 4 : 3} className="px-5 py-16 text-center">
                    <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-gray-100 mb-3">
                      <Layers className="h-7 w-7 text-gray-400" />
                    </div>
                    <p className="text-sm font-semibold text-gray-600">No models found</p>
                    <p className="text-xs text-gray-400 mt-1">
                      {searchTerm ? 'Try different search terms.' : 'Add your first model to get started.'}
                    </p>
                  </td>
                </tr>
              ) : filtered.map(model => (
                <tr key={model.id} className="hover:bg-gray-50/60 transition-colors border-b border-gray-50">
                  <td className="px-5 py-2">
                    <p className="font-semibold text-gray-900 text-sm">{model.name}</p>
                  </td>
                  {selectedMakeId === 'all' && (
                    <td className="px-5 py-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 bg-blue-50 px-2.5 py-1 rounded-full">
                        <Car className="h-3 w-3" />
                        {getMakeName(model.categoryId)}
                      </span>
                    </td>
                  )}
                  <td className="px-5 py-2">
                    <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${
                      model.isActive ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${model.isActive ? 'bg-green-500' : 'bg-gray-400'}`} />
                      {model.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-5 py-2">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleToggleStatus(model.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                          model.isActive
                            ? 'bg-red-50 text-red-600 hover:bg-red-100'
                            : 'bg-green-50 text-green-700 hover:bg-green-100'
                        }`}
                      >
                        {model.isActive ? <XCircle className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                      </button>
                      <button
                        onClick={() => handleEdit(model)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 text-xs font-semibold transition-colors"
                      >
                        <Edit className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(model.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 text-xs font-semibold transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Slide-in Form */}
        {showForm && (
          <div className="w-80 shrink-0 bg-white rounded-2xl border border-gray-100 shadow-sm p-5 self-start">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-gray-900">{editingModel ? 'Edit Model' : 'Add Model'}</h3>
              <button onClick={resetForm} className="p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">Vehicle Make *</label>
                <select
                  name="categoryId"
                  value={formData.categoryId}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  <option value="">Select Make</option>
                  {categories.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">Model Name *</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="e.g. Corolla, X5, C-Class"
                  required
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">Description</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  rows={3}
                  placeholder="Optional notes..."
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                />
              </div>

              <label className="flex items-center gap-3 cursor-pointer select-none">
                <div className="relative">
                  <input type="checkbox" name="isActive" checked={formData.isActive} onChange={handleInputChange} className="sr-only" />
                  <div className={`w-10 h-5 rounded-full transition-colors ${formData.isActive ? 'bg-purple-600' : 'bg-gray-300'}`}>
                    <div className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${formData.isActive ? 'translate-x-5' : ''}`} />
                  </div>
                </div>
                <span className="text-sm font-medium text-gray-700">Active</span>
              </label>

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex-1 px-3 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-700 font-semibold hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-semibold transition-colors"
                >
                  <Save className="h-4 w-4" />
                  {editingModel ? 'Save' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}

export default Models
