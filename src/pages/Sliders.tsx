import React, { useState, useEffect, useRef } from 'react'
import { cloudinaryService } from '../services/cloudinary'
import {
  Plus, Trash2, X, Upload, Image as ImageIcon,
  Loader2, GripVertical, Eye, EyeOff,
} from 'lucide-react'

const API_BASE = '/api'

interface Slide {
  id: number
  imageUrl: string
  title: string
  subtitle: string
  isActive: boolean
  order: number
}

const Sliders: React.FC = () => {
  const [slides, setSlides] = useState<Slide[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [previewUrl, setPreviewUrl] = useState('')
  const [formData, setFormData] = useState({ title: '', subtitle: '', imageUrl: '', isActive: true })
  const [draggedId, setDraggedId] = useState<number | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const fetchSlides = async () => {
    try {
      const res = await fetch(`${API_BASE}/sliders/all`)
      if (res.ok) setSlides(await res.json())
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchSlides() }, [])

  const openModal = () => {
    setFormData({ title: '', subtitle: '', imageUrl: '', isActive: true })
    setPreviewUrl('')
    setShowModal(true)
  }

  const closeModal = () => { setShowModal(false); setPreviewUrl('') }

  const handleFile = async (file: File) => {
    if (!file.type.startsWith('image/')) return alert('Please select an image file.')
    if (file.size > 10 * 1024 * 1024) return alert('File must be under 10MB.')
    setUploading(true)
    try {
      const result = await cloudinaryService.uploadImage(file, { folder: 'gold-standard-sliders', tags: ['slider'] })
      setPreviewUrl(result.secure_url)
      setFormData(prev => ({ ...prev, imageUrl: result.secure_url }))
    } catch {
      alert('Upload failed. Please try again.')
    } finally {
      setUploading(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }

  const handleSave = async () => {
    if (!formData.imageUrl) return alert('Please upload an image.')
    setSaving(true)
    try {
      const res = await fetch(`${API_BASE}/sliders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, order: slides.length }),
      })
      if (res.ok) {
        await fetchSlides()
        closeModal()
      } else {
        alert('Failed to save slide.')
      }
    } finally {
      setSaving(false)
    }
  }

  const toggleActive = async (slide: Slide) => {
    const res = await fetch(`${API_BASE}/sliders/${slide.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !slide.isActive }),
    })
    if (res.ok) setSlides(prev => prev.map(s => s.id === slide.id ? { ...s, isActive: !s.isActive } : s))
  }

  const deleteSlide = async (id: number) => {
    if (!confirm('Remove this slide?')) return
    const res = await fetch(`${API_BASE}/sliders/${id}`, { method: 'DELETE' })
    if (res.ok) setSlides(prev => prev.filter(s => s.id !== id))
  }

  // Drag-to-reorder (optimistic UI; persists order via PUT)
  const handleDragStart = (id: number) => setDraggedId(id)
  const handleDragOverRow = (e: React.DragEvent, id: number) => {
    e.preventDefault()
    if (!draggedId || draggedId === id) return
    setSlides(prev => {
      const from = prev.findIndex(s => s.id === draggedId)
      const to = prev.findIndex(s => s.id === id)
      if (from === -1 || to === -1) return prev
      const next = [...prev]
      const [item] = next.splice(from, 1)
      next.splice(to, 0, item)
      return next.map((s, i) => ({ ...s, order: i }))
    })
  }
  const handleDragEnd = async () => {
    setDraggedId(null)
    // Persist new order
    await Promise.all(
      slides.map(s => fetch(`${API_BASE}/sliders/${s.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order: s.order }),
      }))
    )
  }

  const activeCount = slides.filter(s => s.isActive).length

  return (
    <div className="space-y-5">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <div className="p-2 rounded-xl bg-indigo-600 text-white">
              <ImageIcon className="h-5 w-5" />
            </div>
            <h1 className="text-xl font-bold text-gray-900">Sliders</h1>
          </div>
          <p className="text-xs text-gray-400 ml-11">
            {loading ? 'Loading...' : `${slides.length} slide${slides.length !== 1 ? 's' : ''} · ${activeCount} active`}
          </p>
        </div>
        <button
          onClick={openModal}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors shadow-sm"
        >
          <Plus className="h-4 w-4" /> Add Slide
        </button>
      </div>

      {/* Slides list */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 text-indigo-500 animate-spin" />
        </div>
      ) : slides.length === 0 ? (
        <div
          className="border-2 border-dashed border-gray-200 rounded-2xl py-20 text-center cursor-pointer hover:border-indigo-300 hover:bg-indigo-50/30 transition-colors"
          onClick={openModal}
        >
          <ImageIcon className="h-10 w-10 text-gray-300 mx-auto mb-3" />
          <p className="text-sm font-semibold text-gray-500">No slides yet</p>
          <p className="text-xs text-gray-400 mt-1">Click to add your first slider image</p>
        </div>
      ) : (
        <div className="space-y-3">
          {slides.map((slide, i) => (
            <div
              key={slide.id}
              draggable
              onDragStart={() => handleDragStart(slide.id)}
              onDragOver={e => handleDragOverRow(e, slide.id)}
              onDragEnd={handleDragEnd}
              className={`flex items-center gap-4 bg-white rounded-2xl border p-3 shadow-sm transition-all ${
                draggedId === slide.id ? 'opacity-40 scale-95' : 'opacity-100'
              } ${!slide.isActive ? 'border-gray-100 opacity-60' : 'border-gray-100'}`}
            >
              <div className="cursor-grab text-gray-300 hover:text-gray-500 shrink-0">
                <GripVertical className="h-5 w-5" />
              </div>
              <span className="text-xs font-bold text-gray-400 w-5 shrink-0">{i + 1}</span>
              <div className="w-28 h-16 rounded-xl overflow-hidden bg-gray-100 shrink-0">
                <img src={slide.imageUrl} alt={slide.title || `Slide ${i + 1}`} className="w-full h-full object-cover" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-800 text-sm truncate">
                  {slide.title || <span className="text-gray-400 font-normal italic">No title</span>}
                </p>
                {slide.subtitle && <p className="text-xs text-gray-400 truncate mt-0.5">{slide.subtitle}</p>}
              </div>
              <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${
                slide.isActive ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-400'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${slide.isActive ? 'bg-green-500' : 'bg-gray-300'}`} />
                {slide.isActive ? 'Active' : 'Hidden'}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => toggleActive(slide)}
                  title={slide.isActive ? 'Hide' : 'Show'}
                  className="p-2 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                >
                  {slide.isActive ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
                <button
                  onClick={() => deleteSlide(slide.id)}
                  className="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Slide Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="font-bold text-gray-900">Add Slide</h2>
              <button onClick={closeModal} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 transition-colors">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-2">Slide Image *</label>
                <div
                  className={`relative border-2 border-dashed rounded-xl transition-colors cursor-pointer ${
                    dragOver ? 'border-indigo-400 bg-indigo-50' : previewUrl ? 'border-green-400 bg-green-50' : 'border-gray-200 hover:border-indigo-300 hover:bg-gray-50'
                  }`}
                  onClick={() => !uploading && fileInputRef.current?.click()}
                  onDrop={handleDrop}
                  onDragOver={e => { e.preventDefault(); setDragOver(true) }}
                  onDragLeave={() => setDragOver(false)}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f) }}
                  />
                  {uploading ? (
                    <div className="flex flex-col items-center py-10 gap-2">
                      <Loader2 className="h-8 w-8 text-indigo-500 animate-spin" />
                      <p className="text-sm text-gray-500">Uploading...</p>
                    </div>
                  ) : previewUrl ? (
                    <div className="relative">
                      <img src={previewUrl} alt="Preview" className="w-full h-48 object-cover rounded-xl" />
                      <button
                        type="button"
                        onClick={e => { e.stopPropagation(); setPreviewUrl(''); setFormData(prev => ({ ...prev, imageUrl: '' })) }}
                        className="absolute top-2 right-2 bg-white/90 hover:bg-white rounded-full p-1 shadow text-gray-600"
                      >
                        <X className="h-4 w-4" />
                      </button>
                      <div className="absolute bottom-2 left-2 bg-green-500 text-white text-xs font-semibold px-2 py-0.5 rounded-full">
                        Uploaded
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center py-10 gap-2">
                      <Upload className="h-8 w-8 text-gray-300" />
                      <p className="text-sm font-medium text-gray-500">Click or drag & drop to upload</p>
                      <p className="text-xs text-gray-400">PNG, JPG, WEBP · max 10MB · recommended 1920×600</p>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Title <span className="text-gray-400 font-normal">(optional)</span></label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="e.g. Premium Cars, Best Deals"
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">Subtitle <span className="text-gray-400 font-normal">(optional)</span></label>
                <input
                  type="text"
                  value={formData.subtitle}
                  onChange={e => setFormData(prev => ({ ...prev, subtitle: e.target.value }))}
                  placeholder="e.g. Fast, reliable, and fresh to your doorstep"
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                />
              </div>

              <label className="flex items-center gap-3 cursor-pointer">
                <div className="relative">
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={e => setFormData(prev => ({ ...prev, isActive: e.target.checked }))}
                    className="sr-only"
                  />
                  <div className={`w-9 h-5 rounded-full transition-colors ${formData.isActive ? 'bg-indigo-600' : 'bg-gray-200'}`}>
                    <div className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${formData.isActive ? 'translate-x-4' : ''}`} />
                  </div>
                </div>
                <span className="text-sm text-gray-700 font-medium">Active</span>
              </label>

              <div className="flex gap-3 pt-1">
                <button
                  onClick={closeModal}
                  className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-600 font-semibold hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  disabled={!formData.imageUrl || uploading || saving}
                  className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors"
                >
                  {saving ? 'Saving...' : 'Add Slide'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Sliders
