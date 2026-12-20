import { useState, useEffect, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { adminApiService, Category, SubCategory } from '../services/api'
import { ArrowLeft, Car, Tag, Gauge, Camera, Settings2, Plus, X, Loader2, Star, ChevronLeft, ChevronRight, ZoomIn, Sparkles } from 'lucide-react'
import CloudinaryUpload from '../components/CloudinaryUpload'
import { CloudinaryUploadResult, cloudinaryService } from '../services/cloudinary'

const ProductForm: React.FC = () => {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const isEditing = !!id

  const [categories, setCategories] = useState<Category[]>([])
  const [subcategories, setSubcategories] = useState<SubCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [galleryUploading, setGalleryUploading] = useState(false)
  const [_uploadedImage, setUploadedImage] = useState<CloudinaryUploadResult | null>(null)
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
  const [featureGroups, setFeatureGroups] = useState<{ title: string; items: string[] }[]>([])
  const [groupItemInputs, setGroupItemInputs] = useState<string[]>([])
  const galleryInputRef = useRef<HTMLInputElement>(null)
  const groupInputRefs = useRef<(HTMLInputElement | null)[]>([])

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    originalPrice: '',
    image: '',
    images: [] as string[],
    brand: '',
    brandId: '',
    alcoholContent: '',
    origin: '',
    tags: [] as string[],
    skus: [] as { code: string; price: number; originalPrice?: number }[],
    stockStatus: 'in_stock' as 'in_stock' | 'out_of_stock',
    isActive: true,
    isFeatured: false,
    isOnOffer: false,
    isNewArrival: false,
    isInShipment: false,
    isPopularWine: false,
    requiresAgeVerification: false,
    showPrice: false,
    categoryId: '',
    subcategoryId: '',
    year: '',
    registration: '',
    engineCapacity: '',
    fuel: '',
    transmission: '',
    mileage: '',
    drive: '',
    exteriorColour: '',
    interiorColour: '',
    condition: '',
    location: '',
  })

  useEffect(() => {
    loadData()
  }, [id])

  const loadData = async () => {
    try {
      setLoading(true)
      const [categoriesData, subcategoriesData] = await Promise.all([
        adminApiService.getCategories(),
        adminApiService.getSubCategories()
      ])

      setCategories(categoriesData)
      setSubcategories(subcategoriesData)

      if (isEditing && id) {
        const product = await adminApiService.getProductById(parseInt(id))
        if (product) {
          const parseBool = (val: unknown, fallback: boolean): boolean => {
            if (val === undefined || val === null) return fallback
            if (typeof val === 'boolean') return val
            if (typeof val === 'number') return val !== 0
            if (typeof val === 'string') return val === '1' || val.toLowerCase() === 'true'
            return Boolean(val)
          }

          const loaded = {
            name: product.name || '',
            description: product.description || '',
            price: product.skus && product.skus.length > 0 ? String(product.skus[0].price) : (product.price ? String(product.price) : ''),
            originalPrice: product.skus && product.skus.length > 0 && product.skus[0].originalPrice ? String(product.skus[0].originalPrice) : (product.originalPrice ? String(product.originalPrice) : ''),
            image: product.image || '',
            images: product.images || [],
            brand: product.brand || '',
            brandId: (product.brandId && product.brandId !== null) ? product.brandId.toString() : '',
            alcoholContent: product.alcoholContent || '',
            origin: product.origin || '',
            tags: product.tags || [],
            skus: product.skus && product.skus.length > 0 ? product.skus : [],
            stockStatus: ((product.stock && product.stock > 0) ? 'in_stock' : 'out_of_stock') as 'in_stock' | 'out_of_stock',
            isActive: parseBool(product.isActive, true),
            isFeatured: parseBool(product.isFeatured, false),
            isOnOffer: parseBool(product.isOnOffer, false),
            isNewArrival: parseBool((product as any).isNewArrival, false),
            isInShipment: parseBool((product as any).isInShipment, false),
            isPopularWine: parseBool((product as any).isPopularWine, false),
            requiresAgeVerification: parseBool(product.requiresAgeVerification, false),
            showPrice: parseBool((product as any).showPrice, false),
            categoryId: product.categoryId ? product.categoryId.toString() : '',
            subcategoryId: (product.subcategoryId && product.subcategoryId !== null) ? product.subcategoryId.toString() : '',
            year: (product as any).specs?.year || '',
            registration: (product as any).specs?.registration || '',
            engineCapacity: (product as any).specs?.engineCapacity || '',
            fuel: (product as any).specs?.fuel || '',
            transmission: (product as any).specs?.transmission || '',
            mileage: (product as any).specs?.mileage || '',
            drive: (product as any).specs?.drive || '',
            exteriorColour: (product as any).specs?.exteriorColour || '',
            interiorColour: (product as any).specs?.interiorColour || '',
            condition: (product as any).specs?.condition || '',
            location: (product as any).specs?.location || '',
          }

          setFormData(loaded)

          // Parse stored feature groups from description JSON
          try {
            const parsed = JSON.parse(product.description || '[]')
            if (Array.isArray(parsed) && parsed.every((g: any) => typeof g.title === 'string' && Array.isArray(g.items))) {
              setFeatureGroups(parsed)
              setGroupItemInputs(parsed.map(() => ''))
            }
          } catch { /* description is plain text or empty */ }

          if (product.image) {
            setUploadedImage({
              public_id: product.image.split('/').pop()?.split('.')[0] || '',
              secure_url: product.image,
              width: 0, height: 0, format: 'jpg', bytes: 0
            })
          }
        }
      }
    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target
    const checked = (e.target as HTMLInputElement).checked
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
  }

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const categoryId = e.target.value
    const currentSubcategory = subcategories.find(sub => sub.id.toString() === formData.subcategoryId)
    const shouldKeepSubcategory = currentSubcategory && currentSubcategory.categoryId.toString() === categoryId
    setFormData(prev => ({ ...prev, categoryId, subcategoryId: shouldKeepSubcategory ? prev.subcategoryId : '' }))
  }

  const handleSubcategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setFormData(prev => ({ ...prev, subcategoryId: e.target.value }))
  }

  const getFilteredSubcategories = () => {
    if (!formData.categoryId) return []
    return subcategories.filter(sub => sub.categoryId.toString() === formData.categoryId)
  }

  // Cover image handlers
  const handleImageUpload = (result: CloudinaryUploadResult) => {
    setUploadedImage(result)
    setFormData(prev => ({ ...prev, image: result.secure_url }))
  }

  const handleImageRemove = () => {
    setUploadedImage(null)
    setFormData(prev => ({ ...prev, image: '' }))
  }

  // Gallery handlers
  const handleGalleryFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return

    setGalleryUploading(true)
    try {
      const results = await cloudinaryService.uploadMultipleImages(files, {
        folder: 'vehicles',
        tags: ['vehicle-gallery']
      })
      const urls = results.map(r => r.secure_url)
      setFormData(prev => ({ ...prev, images: [...prev.images, ...urls] }))
    } catch (error) {
      console.error('Gallery upload failed:', error)
      alert('Failed to upload one or more images. Please try again.')
    } finally {
      setGalleryUploading(false)
      if (galleryInputRef.current) galleryInputRef.current.value = ''
    }
  }

  const handleRemoveGalleryImage = (url: string) => {
    setFormData(prev => ({ ...prev, images: prev.images.filter(img => img !== url) }))
  }

  // Set a gallery image as the cover
  const handleSetAsCover = (url: string) => {
    const oldCover = formData.image
    setFormData(prev => ({
      ...prev,
      image: url,
      images: oldCover
        ? prev.images.map(img => img === url ? oldCover : img)
        : prev.images.filter(img => img !== url)
    }))
    setUploadedImage({ public_id: '', secure_url: url, width: 0, height: 0, format: 'jpg', bytes: 0 })
  }

  const openLightbox = (index: number) => setLightboxIndex(index)
  const closeLightbox = () => setLightboxIndex(null)

  useEffect(() => {
    if (lightboxIndex === null) return
    const photos = [
      ...(formData.image ? [formData.image] : []),
      ...formData.images
    ]
    const total = photos.length
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null)
      if (e.key === 'ArrowLeft') setLightboxIndex(i => i !== null ? (i - 1 + total) % total : null)
      if (e.key === 'ArrowRight') setLightboxIndex(i => i !== null ? (i + 1) % total : null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightboxIndex, formData.image, formData.images])

  const addGroup = () => {
    setFeatureGroups(prev => [...prev, { title: '', items: [] }])
    setGroupItemInputs(prev => [...prev, ''])
    setTimeout(() => {
      const idx = featureGroups.length
      groupInputRefs.current[idx]?.focus()
    }, 50)
  }

  const removeGroup = (gi: number) => {
    setFeatureGroups(prev => prev.filter((_, i) => i !== gi))
    setGroupItemInputs(prev => prev.filter((_, i) => i !== gi))
  }

  const updateGroupTitle = (gi: number, title: string) => {
    setFeatureGroups(prev => prev.map((g, i) => i === gi ? { ...g, title } : g))
  }

  const addItemToGroup = (gi: number, val: string) => {
    const trimmed = val.trim().replace(/,+$/, '')
    if (!trimmed) return
    setFeatureGroups(prev => prev.map((g, i) =>
      i === gi && !g.items.includes(trimmed) ? { ...g, items: [...g.items, trimmed] } : g
    ))
    setGroupItemInputs(prev => prev.map((v, i) => i === gi ? '' : v))
  }

  const removeItemFromGroup = (gi: number, item: string) => {
    setFeatureGroups(prev => prev.map((g, i) =>
      i === gi ? { ...g, items: g.items.filter(it => it !== item) } : g
    ))
  }

  const handleGroupItemKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, gi: number) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      addItemToGroup(gi, groupItemInputs[gi] || '')
    } else if (e.key === 'Backspace' && !groupItemInputs[gi] && featureGroups[gi].items.length > 0) {
      setFeatureGroups(prev => prev.map((g, i) =>
        i === gi ? { ...g, items: g.items.slice(0, -1) } : g
      ))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const priceVal = parseFloat(formData.price)
    if (!formData.price || isNaN(priceVal) || priceVal <= 0) {
      alert('Please enter a valid price.')
      return
    }

    const originalPriceVal = formData.originalPrice ? parseFloat(formData.originalPrice) : undefined

    try {
      setSaving(true)
      const flatItems = featureGroups.flatMap(g => g.items)
      const productData = {
        name: formData.name,
        description: featureGroups.length > 0 ? JSON.stringify(featureGroups) : '',
        price: priceVal,
        originalPrice: originalPriceVal,
        stock: formData.stockStatus === 'in_stock' ? 100 : 0,
        image: formData.image,
        images: Array.isArray(formData.images) ? formData.images : [],
        brand: formData.brand || '',
        ...(formData.brandId && formData.brandId !== '' ? { brandId: parseInt(formData.brandId) } : {}),
        alcoholContent: '',
        volume: '',
        origin: '',
        tags: flatItems,
        skus: [{ code: 'PRICE', price: priceVal, originalPrice: originalPriceVal }],
        rating: 0,
        reviewCount: 0,
        isActive: formData.isActive,
        isFeatured: formData.isFeatured,
        isOnOffer: formData.isOnOffer,
        isNewArrival: formData.isNewArrival,
        isInShipment: formData.isInShipment,
        isPopularWine: false,
        requiresAgeVerification: false,
        showPrice: formData.showPrice,
        categoryId: parseInt(formData.categoryId),
        subcategoryId: formData.subcategoryId && formData.subcategoryId !== '' ? parseInt(formData.subcategoryId) : undefined,
        specs: {
          year: formData.year,
          registration: formData.registration,
          engineCapacity: formData.engineCapacity,
          fuel: formData.fuel,
          transmission: formData.transmission,
          mileage: formData.mileage,
          drive: formData.drive,
          exteriorColour: formData.exteriorColour,
          interiorColour: formData.interiorColour,
          condition: formData.condition,
          location: formData.location,
        },
      }

      if (isEditing && id) {
        await adminApiService.updateProduct(parseInt(id), productData)
      } else {
        await adminApiService.createProduct(productData)
      }

      navigate('/products')
    } catch (error) {
      console.error('Error saving product:', error)
      alert('Error saving vehicle. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3">
        <div className="animate-spin rounded-full h-10 w-10 border-2 border-blue-500 border-t-transparent" />
        <p className="text-sm text-gray-500">Loading vehicle data…</p>
      </div>
    )
  }

  const allPhotos = [
    ...(formData.image ? [{ url: formData.image, isCover: true }] : []),
    ...formData.images.map(url => ({ url, isCover: false }))
  ]

  return (
    <div className="w-full pb-24">

      {/* ── Header ── */}
      <div className="flex items-center gap-3 pt-0 pb-1 mb-0">
        <button
          onClick={() => navigate('/products')}
          className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-xl font-bold text-gray-900">
            {isEditing ? 'Edit Vehicle' : 'Add New Vehicle'}
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            {isEditing ? 'Update the vehicle listing details below.' : 'Fill in the details to create a new vehicle listing.'}
          </p>
        </div>
      </div>

      {/* ── On Offer Banner ── */}
      {isEditing && formData.isOnOffer && (
        <div className="flex items-center gap-3 rounded-xl border border-orange-300 bg-orange-50 px-4 py-3 mb-4">
          <span className="text-xl">🏷️</span>
          <div>
            <p className="text-sm font-semibold text-orange-800">This vehicle is currently on offer</p>
            <p className="text-xs text-orange-600 mt-0.5">It appears in the Offers section. Uncheck "On Offer" in settings to remove it.</p>
          </div>
        </div>
      )}

      {/* ── In Shipment Banner ── */}
      {isEditing && formData.isInShipment && (
        <div className="flex items-center gap-3 rounded-xl border border-blue-300 bg-blue-50 px-4 py-3 mb-4">
          <span className="text-xl">🚢</span>
          <div>
            <p className="text-sm font-semibold text-blue-800">This vehicle is currently in shipment</p>
            <p className="text-xs text-blue-600 mt-0.5">It is marked as en route to Kenya. Uncheck "In Shipment" once it has arrived.</p>
          </div>
        </div>
      )}

      {/* ── New Arrival Banner ── */}
      {isEditing && formData.isNewArrival && (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 mb-4">
          <span className="text-xl">✨</span>
          <div>
            <p className="text-sm font-semibold text-emerald-800">This vehicle is marked as a New Arrival</p>
            <p className="text-xs text-emerald-600 mt-0.5">It appears in the New Arrivals section. Uncheck "New Arrival" in settings to remove it.</p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">

        {/* ── Two-column grid ── */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">

          {/* ════ LEFT COLUMN (2/3) ════ */}
          <div className="xl:col-span-2 space-y-5">

            {/* 1 · Vehicle Identity */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="flex items-center gap-2.5 px-5 py-4 border-b border-gray-100 bg-gray-50">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-100 text-blue-600 text-xs font-bold">1</span>
                <Car className="h-4 w-4 text-gray-500" />
                <h2 className="text-sm font-semibold text-gray-800">Vehicle Identity</h2>
              </div>
              <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-gray-600 mb-1.5">Vehicle Name <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                    placeholder="e.g. Toyota Land Cruiser V8 2021"
                    className="admin-input w-full px-3 py-2.5 text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1.5">Make <span className="text-red-500">*</span></label>
                  <select
                    name="categoryId"
                    value={formData.categoryId}
                    onChange={handleCategoryChange}
                    required
                    className="admin-input w-full px-3 py-2.5 text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select make…</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1.5">Model</label>
                  <select
                    name="subcategoryId"
                    value={formData.subcategoryId}
                    onChange={handleSubcategoryChange}
                    disabled={!formData.categoryId}
                    className="admin-input w-full px-3 py-2.5 text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                  >
                    <option value="">Select model…</option>
                    {getFilteredSubcategories().map(sub => (
                      <option key={sub.id} value={sub.id}>{sub.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1.5">Condition</label>
                  <select
                    name="condition"
                    value={formData.condition}
                    onChange={handleInputChange}
                    className="admin-input w-full px-3 py-2.5 text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select condition…</option>
                    <option value="Brand New">Brand New</option>
                    <option value="Foreign Used">Foreign Used</option>
                    <option value="Local Used">Local Used</option>
                  </select>
                </div>
              </div>
            </div>

            {/* 2 · Specifications */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="flex items-center gap-2.5 px-5 py-4 border-b border-gray-100 bg-gray-50">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-100 text-blue-600 text-xs font-bold">2</span>
                <Gauge className="h-4 w-4 text-gray-500" />
                <h2 className="text-sm font-semibold text-gray-800">Specifications</h2>
              </div>
              <div className="p-5 grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1.5">Year</label>
                  <input type="text" name="year" value={formData.year} onChange={handleInputChange} placeholder="e.g. 2021"
                    className="admin-input w-full px-3 py-2.5 text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1.5">Registration</label>
                  <select name="registration" value={formData.registration} onChange={handleInputChange}
                    className="admin-input w-full px-3 py-2.5 text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">Select…</option>
                    <option value="Registered">Registered</option>
                    <option value="Unregistered">Unregistered</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1.5">Engine Capacity</label>
                  <input type="text" name="engineCapacity" value={formData.engineCapacity} onChange={handleInputChange} placeholder="e.g. 2000cc"
                    className="admin-input w-full px-3 py-2.5 text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1.5">Fuel Type</label>
                  <select name="fuel" value={formData.fuel} onChange={handleInputChange}
                    className="admin-input w-full px-3 py-2.5 text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">Select…</option>
                    <option value="Petrol">Petrol</option>
                    <option value="Diesel">Diesel</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="Electric">Electric</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1.5">Transmission</label>
                  <select name="transmission" value={formData.transmission} onChange={handleInputChange}
                    className="admin-input w-full px-3 py-2.5 text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">Select…</option>
                    <option value="Automatic">Automatic</option>
                    <option value="Manual">Manual</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1.5">Mileage</label>
                  <input type="text" name="mileage" value={formData.mileage} onChange={handleInputChange} placeholder="e.g. 35,000 KM"
                    className="admin-input w-full px-3 py-2.5 text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1.5">Drive</label>
                  <select name="drive" value={formData.drive} onChange={handleInputChange}
                    className="admin-input w-full px-3 py-2.5 text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">Select…</option>
                    <option value="2WD">2WD</option>
                    <option value="4WD">4WD</option>
                    <option value="AWD">AWD</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1.5">Exterior Colour</label>
                  <input type="text" name="exteriorColour" value={formData.exteriorColour} onChange={handleInputChange} placeholder="e.g. Pearl White"
                    className="admin-input w-full px-3 py-2.5 text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1.5">Interior Colour</label>
                  <input type="text" name="interiorColour" value={formData.interiorColour} onChange={handleInputChange} placeholder="e.g. Black Leather"
                    className="admin-input w-full px-3 py-2.5 text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1.5">Location</label>
                  <input type="text" name="location" value={formData.location} onChange={handleInputChange} placeholder="e.g. Nairobi"
                    className="admin-input w-full px-3 py-2.5 text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div className="col-span-1">
                  <label className={`flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer transition-colors ${formData.isInShipment ? 'border-blue-400 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`}>
                    <input
                      type="checkbox"
                      name="isInShipment"
                      checked={formData.isInShipment}
                      onChange={handleInputChange}
                      className="w-4 h-4 text-blue-500 rounded focus:ring-2 focus:ring-blue-400"
                    />
                    <div>
                      <span className={`text-sm font-semibold ${formData.isInShipment ? 'text-blue-700' : 'text-gray-700'}`}>🚢 In Shipment</span>
                      <p className="text-xs text-gray-500 mt-0.5 leading-tight">Vehicle is currently en route to Kenya</p>
                    </div>
                  </label>
                </div>
              </div>
            </div>

          </div>

          {/* ════ RIGHT COLUMN (1/3) ════ */}
          <div className="space-y-5">

            {/* Pricing */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="flex items-center gap-2.5 px-5 py-4 border-b border-gray-100 bg-gray-50">
                <Tag className="h-4 w-4 text-gray-500" />
                <h2 className="text-sm font-semibold text-gray-800">Pricing</h2>
              </div>
              <div className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1.5">
                    Asking Price (KSh) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-400">KSh</span>
                    <input
                      type="number"
                      name="price"
                      value={formData.price}
                      onChange={handleInputChange}
                      required
                      min="0"
                      placeholder="4,200,000"
                      className="admin-input w-full pl-10 pr-3 py-2.5 text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1.5">
                    Original Price (KSh)
                    <span className="ml-1 text-gray-400 font-normal">— shows strikethrough</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-400">KSh</span>
                    <input
                      type="number"
                      name="originalPrice"
                      value={formData.originalPrice}
                      onChange={handleInputChange}
                      min="0"
                      placeholder="4,500,000"
                      className="admin-input w-full pl-10 pr-3 py-2.5 text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Status & Settings */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="flex items-center gap-2.5 px-5 py-4 border-b border-gray-100 bg-gray-50">
                <Settings2 className="h-4 w-4 text-gray-500" />
                <h2 className="text-sm font-semibold text-gray-800">Status &amp; Settings</h2>
              </div>
              <div className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1.5">Availability <span className="text-red-500">*</span></label>
                  <select
                    name="stockStatus"
                    value={formData.stockStatus}
                    onChange={handleInputChange}
                    required
                    className="admin-input w-full px-3 py-2.5 text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="in_stock">Available</option>
                    <option value="out_of_stock">Sold / Unavailable</option>
                  </select>
                </div>

                <label className={`flex items-start gap-3 p-3 rounded-lg border-2 cursor-pointer transition-colors ${formData.isOnOffer ? 'border-orange-400 bg-orange-50' : 'border-gray-200 hover:border-gray-300'}`}>
                  <input
                    type="checkbox"
                    name="isOnOffer"
                    checked={formData.isOnOffer}
                    onChange={handleInputChange}
                    className="mt-0.5 w-4 h-4 text-orange-500 rounded focus:ring-2 focus:ring-orange-400"
                  />
                  <div>
                    <span className={`text-sm font-semibold ${formData.isOnOffer ? 'text-orange-700' : 'text-gray-700'}`}>On Offer</span>
                    <p className="text-xs text-gray-500 mt-0.5 leading-tight">Appears in the website's Offers section</p>
                  </div>
                </label>

                <label className={`flex items-start gap-3 p-3 rounded-lg border-2 cursor-pointer transition-colors ${formData.isNewArrival ? 'border-emerald-400 bg-emerald-50' : 'border-gray-200 hover:border-gray-300'}`}>
                  <input
                    type="checkbox"
                    name="isNewArrival"
                    checked={formData.isNewArrival}
                    onChange={handleInputChange}
                    className="mt-0.5 w-4 h-4 text-emerald-500 rounded focus:ring-2 focus:ring-emerald-400"
                  />
                  <div>
                    <span className={`text-sm font-semibold ${formData.isNewArrival ? 'text-emerald-700' : 'text-gray-700'}`}>New Arrival</span>
                    <p className="text-xs text-gray-500 mt-0.5 leading-tight">Appears in the New Arrivals section</p>
                  </div>
                </label>

                <div className="pt-1 space-y-3">
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input type="checkbox" name="isActive" checked={formData.isActive} onChange={handleInputChange}
                      className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500" />
                    <div>
                      <span className="text-sm font-medium text-gray-700">Active</span>
                      <p className="text-xs text-gray-400">Visible on the website</p>
                    </div>
                  </label>
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input type="checkbox" name="isFeatured" checked={formData.isFeatured} onChange={handleInputChange}
                      className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500" />
                    <div>
                      <span className="text-sm font-medium text-gray-700">Featured</span>
                      <p className="text-xs text-gray-400">Highlighted on the homepage</p>
                    </div>
                  </label>
                  <label className={`flex items-center gap-2.5 cursor-pointer p-3 rounded-lg border-2 transition-colors ${formData.showPrice ? 'border-green-400 bg-green-50' : 'border-gray-200 hover:border-gray-300'}`}>
                    <input type="checkbox" name="showPrice" checked={formData.showPrice} onChange={handleInputChange}
                      className="w-4 h-4 text-green-600 rounded focus:ring-2 focus:ring-green-500" />
                    <div>
                      <span className={`text-sm font-medium ${formData.showPrice ? 'text-green-700' : 'text-gray-700'}`}>Show Price</span>
                      <p className="text-xs text-gray-400">Display asking price to website visitors</p>
                    </div>
                  </label>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* ── Full-width Photos Section ── */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gray-50">
            <div className="flex items-center gap-2.5">
              <Camera className="h-4 w-4 text-gray-500" />
              <h2 className="text-sm font-semibold text-gray-800">Vehicle Photos</h2>
              <span className="text-xs text-gray-400 font-normal">
                {allPhotos.length} {allPhotos.length === 1 ? 'photo' : 'photos'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => galleryInputRef.current?.click()}
              disabled={galleryUploading}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors disabled:opacity-50"
            >
              {galleryUploading
                ? <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Uploading…</>
                : <><Plus className="h-3.5 w-3.5" /> Add Photos</>
              }
            </button>
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleGalleryFileChange}
            />
          </div>

          <div className="p-5">
            {allPhotos.length === 0 ? (
              /* Empty state — clicking the whole area opens file picker */
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="w-full border-2 border-dashed border-gray-300 rounded-xl py-12 flex flex-col items-center gap-3 text-gray-400 hover:border-blue-400 hover:text-blue-500 hover:bg-blue-50 transition-colors"
              >
                <Camera className="h-8 w-8" />
                <div className="text-center">
                  <p className="text-sm font-medium">Click to add vehicle photos</p>
                  <p className="text-xs mt-1">You can select multiple images at once · PNG, JPG up to 10MB each</p>
                </div>
              </button>
            ) : (
              <div className="space-y-4">
                {/* Cover photo row */}
                <div>
                  <p className="text-xs font-medium text-gray-500 mb-2">Cover Photo</p>
                  {formData.image ? (
                    <div className="relative inline-block group">
                      <img
                        src={formData.image}
                        alt="Cover"
                        className="h-48 w-72 object-cover rounded-xl border-2 border-blue-400 shadow cursor-zoom-in"
                        onClick={() => openLightbox(0)}
                      />
                      <div className="absolute top-2 left-2">
                        <span className="flex items-center gap-1 bg-blue-500 text-white text-xs font-semibold px-2 py-0.5 rounded-full">
                          <Star className="h-3 w-3 fill-white" /> Cover
                        </span>
                      </div>
                      {/* zoom hint */}
                      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none rounded-xl bg-black/20">
                        <ZoomIn className="h-7 w-7 text-white drop-shadow" />
                      </div>
                      <button
                        type="button"
                        onClick={handleImageRemove}
                        className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 bg-red-500 text-white rounded-full p-1 transition-opacity hover:bg-red-600"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="inline-flex items-center justify-center h-48 w-72 border-2 border-dashed border-gray-300 rounded-xl text-gray-400">
                      <div className="text-center">
                        <Camera className="h-6 w-6 mx-auto mb-1" />
                        <p className="text-xs">No cover photo</p>
                        <p className="text-xs text-gray-400 mt-0.5">Hover a gallery photo and click "Set as Cover"</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Gallery grid */}
                {formData.images.length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-gray-500 mb-2">Gallery ({formData.images.length})</p>
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
                      {formData.images.map((url, i) => (
                        <div key={i} className="relative group aspect-square">
                          <img
                            src={url}
                            alt={`Gallery ${i + 1}`}
                            className="w-full h-full object-cover rounded-lg border border-gray-200 cursor-zoom-in"
                            onClick={() => openLightbox(formData.image ? i + 1 : i)}
                          />
                          {/* Hover overlay */}
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 rounded-lg transition-opacity flex flex-col items-center justify-center gap-1.5 p-1">
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); openLightbox(formData.image ? i + 1 : i) }}
                              className="w-full text-center bg-white/90 text-gray-800 text-xs font-medium py-1 rounded hover:bg-white transition-colors flex items-center justify-center gap-1"
                            >
                              <ZoomIn className="h-3 w-3" /> View
                            </button>
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); handleSetAsCover(url) }}
                              className="w-full text-center bg-blue-500 text-white text-xs font-medium py-1 rounded hover:bg-blue-600 transition-colors"
                            >
                              Set Cover
                            </button>
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); handleRemoveGalleryImage(url) }}
                              className="w-full text-center bg-red-500 text-white text-xs font-medium py-1 rounded hover:bg-red-600 transition-colors"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ))}

                      {/* Add more tile */}
                      <button
                        type="button"
                        onClick={() => galleryInputRef.current?.click()}
                        disabled={galleryUploading}
                        className="aspect-square border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center gap-1 text-gray-400 hover:border-blue-400 hover:text-blue-500 hover:bg-blue-50 transition-colors disabled:opacity-50"
                      >
                        {galleryUploading
                          ? <Loader2 className="h-5 w-5 animate-spin" />
                          : <><Plus className="h-5 w-5" /><span className="text-xs">Add</span></>
                        }
                      </button>
                    </div>
                  </div>
                )}

                {/* Upload cover separately if no cover but has gallery */}
                {!formData.image && (
                  <div>
                    <p className="text-xs font-medium text-gray-500 mb-2">Or upload a dedicated cover photo</p>
                    <CloudinaryUpload
                      onUpload={handleImageUpload}
                      onRemove={handleImageRemove}
                      currentImage={formData.image}
                      folder="vehicles"
                      className="max-w-sm"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ── Features ── */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gray-50">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-4 w-4 text-gray-500" />
              <h2 className="text-sm font-semibold text-gray-800">Features</h2>
              {featureGroups.length > 0 && (
                <span className="text-xs text-gray-400 font-normal">
                  {featureGroups.length} {featureGroups.length === 1 ? 'group' : 'groups'} · {featureGroups.reduce((s, g) => s + g.items.length, 0)} items
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={addGroup}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" /> Add Group
            </button>
          </div>

          <div className="p-5 space-y-4">
            {featureGroups.length === 0 ? (
              <button
                type="button"
                onClick={addGroup}
                className="w-full border-2 border-dashed border-gray-300 rounded-xl py-8 flex flex-col items-center gap-2 text-gray-400 hover:border-blue-400 hover:text-blue-500 hover:bg-blue-50 transition-colors"
              >
                <Sparkles className="h-6 w-6" />
                <div className="text-center">
                  <p className="text-sm font-medium">Add feature groups</p>
                  <p className="text-xs mt-0.5">e.g. Safety, Comfort, Entertainment…</p>
                </div>
              </button>
            ) : (
              featureGroups.map((group, gi) => (
                <div key={gi} className="border border-gray-200 rounded-xl overflow-hidden">
                  {/* Group header with editable title */}
                  <div className="flex items-center gap-2 px-4 py-2.5 bg-gray-50 border-b border-gray-200">
                    <input
                      type="text"
                      value={group.title}
                      onChange={e => updateGroupTitle(gi, e.target.value)}
                      placeholder="Group title e.g. Safety Features"
                      className="flex-1 bg-transparent outline-none text-sm font-semibold text-gray-800 placeholder-gray-400"
                    />
                    <button
                      type="button"
                      onClick={() => removeGroup(gi)}
                      className="p-1 rounded text-gray-400 hover:bg-red-50 hover:text-red-500 transition-colors"
                      title="Remove group"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Tag chips + input */}
                  <div
                    className="flex flex-wrap gap-2 p-3 cursor-text focus-within:bg-blue-50/30 transition-colors"
                    onClick={() => groupInputRefs.current[gi]?.focus()}
                  >
                    {group.items.map((item, ii) => (
                      <span key={ii} className="inline-flex items-center gap-1.5 pl-3 pr-2 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded-full border border-blue-200 select-none">
                        {item}
                        <button
                          type="button"
                          onClick={e => { e.stopPropagation(); removeItemFromGroup(gi, item) }}
                          className="flex items-center justify-center w-4 h-4 rounded-full text-blue-500 hover:bg-blue-200 hover:text-blue-700 transition-colors"
                        >
                          <X className="h-2.5 w-2.5" />
                        </button>
                      </span>
                    ))}
                    <input
                      ref={el => { groupInputRefs.current[gi] = el }}
                      type="text"
                      value={groupItemInputs[gi] || ''}
                      onChange={e => setGroupItemInputs(prev => prev.map((v, i) => i === gi ? e.target.value : v))}
                      onKeyDown={e => handleGroupItemKeyDown(e, gi)}
                      onBlur={() => { if (groupItemInputs[gi]?.trim()) addItemToGroup(gi, groupItemInputs[gi]) }}
                      placeholder={group.items.length === 0 ? 'Type a feature and press Enter…' : 'Add another…'}
                      className="flex-1 min-w-[180px] bg-transparent outline-none text-sm text-gray-700 placeholder-gray-400 py-1"
                    />
                  </div>
                </div>
              ))
            )}

            {featureGroups.length > 0 && (
              <p className="text-xs text-gray-400">
                Press <kbd className="px-1 py-0.5 bg-gray-100 border border-gray-300 rounded text-gray-500 font-mono text-[10px]">Enter</kbd> or{' '}
                <kbd className="px-1 py-0.5 bg-gray-100 border border-gray-300 rounded text-gray-500 font-mono text-[10px]">,</kbd> to add an item · <kbd className="px-1 py-0.5 bg-gray-100 border border-gray-300 rounded text-gray-500 font-mono text-[10px]">Backspace</kbd> to remove last
              </p>
            )}
          </div>
        </div>

        {/* ── Sticky Save Bar ── */}
        <div className="fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-gray-200 shadow-lg">
          <div className="w-full px-4 py-3 flex items-center justify-between gap-4">
            <p className="text-xs text-gray-500 hidden sm:block">
              {isEditing ? 'Editing vehicle listing' : 'Creating new vehicle listing'}
              {allPhotos.length > 0 && <span className="ml-2 text-gray-400">· {allPhotos.length} photo{allPhotos.length !== 1 ? 's' : ''}</span>}
            </p>
            <div className="flex items-center gap-3 ml-auto">
              <button
                type="button"
                onClick={() => navigate('/products')}
                className="px-5 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="admin-button px-6 py-2 text-sm font-medium rounded-lg text-white transition-colors disabled:opacity-60 flex items-center gap-2"
              >
                {saving && <span className="inline-block w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                {saving ? 'Saving…' : (isEditing ? 'Update Vehicle' : 'Create Vehicle')}
              </button>
            </div>
          </div>
        </div>

      </form>
      {/* ── Lightbox ── */}
      {lightboxIndex !== null && (() => {
        const photos = [
          ...(formData.image ? [formData.image] : []),
          ...formData.images
        ]
        const total = photos.length
        const src = photos[lightboxIndex]
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/90"
            onClick={closeLightbox}
          >
            {/* Close */}
            <button
              type="button"
              onClick={closeLightbox}
              className="absolute top-4 right-4 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 rounded-full p-2 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Counter */}
            <div className="absolute top-4 left-1/2 -translate-x-1/2 text-white/70 text-sm font-medium">
              {lightboxIndex + 1} / {total}
            </div>

            {/* Prev */}
            {total > 1 && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setLightboxIndex(i => i !== null ? (i - 1 + total) % total : null) }}
                className="absolute left-4 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 rounded-full p-3 transition-colors"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
            )}

            {/* Image */}
            <img
              src={src}
              alt={`Photo ${lightboxIndex + 1}`}
              className="max-h-[85vh] max-w-[90vw] object-contain rounded-lg shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />

            {/* Next */}
            {total > 1 && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setLightboxIndex(i => i !== null ? (i + 1) % total : null) }}
                className="absolute right-4 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 rounded-full p-3 transition-colors"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            )}

            {/* Dot strip */}
            {total > 1 && (
              <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex gap-1.5">
                {photos.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={(e) => { e.stopPropagation(); setLightboxIndex(i) }}
                    className={`w-2 h-2 rounded-full transition-colors ${i === lightboxIndex ? 'bg-white' : 'bg-white/40 hover:bg-white/70'}`}
                  />
                ))}
              </div>
            )}
          </div>
        )
      })()}

    </div>
  )
}

export default ProductForm
