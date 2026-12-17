import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { adminApiService, Product, Category } from '../services/api'
import { Plus, Edit, Trash2, Search, ChevronDown, Tag, Star, Sparkles, Ship, Car, X } from 'lucide-react'
import Pagination from '../components/ui/Pagination'

const parseBool = (val: unknown): boolean => {
  if (val === undefined || val === null) return false
  if (typeof val === 'boolean') return val
  if (typeof val === 'number') return val !== 0
  if (typeof val === 'string') return val === '1' || val.toLowerCase() === 'true'
  return Boolean(val)
}

type FilterKey = 'onOffer' | 'featured' | 'newArrival' | 'inShipment'

const filterConfig: Record<FilterKey, { label: string; icon: React.ReactNode; active: string; inactive: string }> = {
  onOffer:     { label: 'On Offer',    icon: <Tag className="h-3 w-3" />,      active: 'bg-orange-500 text-white border-orange-600',  inactive: 'bg-white text-orange-600 border-orange-200 hover:bg-orange-50' },
  featured:    { label: 'Featured',   icon: <Star className="h-3 w-3" />,      active: 'bg-blue-500 text-white border-blue-600',      inactive: 'bg-white text-blue-600 border-blue-200 hover:bg-blue-50'      },
  newArrival:  { label: 'New Arrival', icon: <Sparkles className="h-3 w-3" />, active: 'bg-emerald-500 text-white border-emerald-600', inactive: 'bg-white text-emerald-600 border-emerald-200 hover:bg-emerald-50' },
  inShipment:  { label: 'In Shipment', icon: <Ship className="h-3 w-3" />,     active: 'bg-sky-500 text-white border-sky-600',        inactive: 'bg-white text-sky-600 border-sky-200 hover:bg-sky-50'          },
}

const statusBadges = (product: Product) => {
  const badges: { label: string; cls: string }[] = []
  if (parseBool(product.isOnOffer))              badges.push({ label: 'On Offer',    cls: 'bg-orange-100 text-orange-700 border-orange-200' })
  if (parseBool(product.isFeatured))             badges.push({ label: 'Featured',    cls: 'bg-blue-100 text-blue-700 border-blue-200'       })
  if (parseBool((product as any).isNewArrival))  badges.push({ label: 'New Arrival', cls: 'bg-emerald-100 text-emerald-700 border-emerald-200' })
  if (parseBool((product as any).isInShipment))  badges.push({ label: 'In Shipment', cls: 'bg-sky-100 text-sky-700 border-sky-200'          })
  if (!parseBool(product.isActive))              badges.push({ label: 'Inactive',    cls: 'bg-gray-100 text-gray-500 border-gray-200'       })
  return badges
}

const Products: React.FC = () => {
  const navigate = useNavigate()
  const [products, setProducts]       = useState<Product[]>([])
  const [categories, setCategories]   = useState<Category[]>([])
  const [loading, setLoading]         = useState(true)
  const [searchTerm, setSearchTerm]   = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [filters, setFilters]         = useState<Record<FilterKey, boolean>>({ onOffer: false, featured: false, newArrival: false, inShipment: false })
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)
  const [deleteId, setDeleteId]       = useState<number | null>(null)
  const [lightbox, setLightbox]       = useState<string | null>(null)

  useEffect(() => { loadData() }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const [productsData, categoriesData] = await Promise.all([
        adminApiService.getProducts(),
        adminApiService.getCategories(),
      ])
      setProducts(productsData)
      setCategories(categoriesData)
    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteId) return
    try {
      await adminApiService.deleteProduct(deleteId)
      setDeleteId(null)
      loadData()
    } catch (error) {
      console.error('Error deleting product:', error)
    }
  }

  const toggleFilter = (key: FilterKey) => setFilters(prev => ({ ...prev, [key]: !prev[key] }))
  const clearFilters = () => setFilters({ onOffer: false, featured: false, newArrival: false, inShipment: false })
  const anyFilter = Object.values(filters).some(Boolean)

  const filtered = products.filter(p => {
    const matchesSearch   = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || p.brand.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = !selectedCategory || p.categoryId.toString() === selectedCategory
    const matchesOnOffer  = !filters.onOffer    || parseBool(p.isOnOffer)
    const matchesFeatured = !filters.featured   || parseBool(p.isFeatured)
    const matchesNew      = !filters.newArrival || parseBool((p as any).isNewArrival)
    const matchesShip     = !filters.inShipment || parseBool((p as any).isInShipment)
    return matchesSearch && matchesCategory && matchesOnOffer && matchesFeatured && matchesNew && matchesShip
  })

  const totalPages = Math.ceil(filtered.length / itemsPerPage)
  const paginated  = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)

  useEffect(() => { setCurrentPage(1) }, [searchTerm, selectedCategory, filters])

  const formatPrice = (n: number) =>
    new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', maximumFractionDigits: 0 }).format(n)

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500" />
    </div>
  )

  return (
    <div className="space-y-4">

      {/* Header */}
      <div className="flex items-center justify-end">
        <button
          onClick={() => navigate('/products/new')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-900 text-white text-sm font-semibold hover:bg-gray-700 transition-colors shadow-sm"
        >
          <Plus className="h-4 w-4" /> Add Vehicle
        </button>
      </div>

      {/* Search + filters bar */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name or brand…"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-900/10 focus:border-gray-400 transition"
            />
          </div>
          {/* Category */}
          <div className="relative sm:w-48">
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
            <select
              value={selectedCategory}
              onChange={e => setSelectedCategory(e.target.value)}
              className="w-full appearance-none pl-3 pr-8 py-2 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-900/10 focus:border-gray-400 transition"
            >
              <option value="">All Categories</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Filter chips */}
        <div className="flex flex-wrap gap-1.5 items-center">
          {(Object.keys(filterConfig) as FilterKey[]).map(key => {
            const cfg = filterConfig[key]
            const on = filters[key]
            return (
              <button
                key={key}
                onClick={() => toggleFilter(key)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-semibold transition-all ${on ? cfg.active : cfg.inactive}`}
              >
                {cfg.icon} {cfg.label}
              </button>
            )
          })}
          {anyFilter && (
            <button onClick={clearFilters} className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-gray-200 bg-gray-50 text-gray-500 text-xs font-medium hover:bg-gray-100 transition">
              Clear
            </button>
          )}
          <span className="ml-auto text-xs text-gray-400">{filtered.length} of {products.length} shown</span>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-900">Inventory</h3>
          <span className="text-xs text-gray-400">{filtered.length} vehicle{filtered.length !== 1 ? 's' : ''}</span>
        </div>

        <div className="overflow-x-auto">
          {paginated.length > 0 ? (
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gray-50">
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-wider border-b border-gray-200">Vehicle</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-wider border-b border-gray-200">Category</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-wider border-b border-gray-200">Status</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-wider border-b border-gray-200">Price</th>
                  <th className="px-4 py-2.5 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-wider border-b border-gray-200">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginated.map(product => {
                  const badges = statusBadges(product)
                  const sku = product.skus?.[0]
                  const price = sku ? sku.price : product.price
                  const original = sku?.originalPrice

                  return (
                    <tr key={product.id} className="hover:bg-gray-50/60 transition-colors border-b border-gray-200">
                      {/* Vehicle */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {product.image ? (
                            <img
                              src={product.image}
                              alt={product.name}
                              onClick={() => setLightbox(product.image!)}
                              className="w-20 h-14 object-cover rounded-xl flex-shrink-0 border border-gray-200 cursor-zoom-in hover:opacity-90 transition-opacity"
                            />
                          ) : (
                            <div className="w-20 h-14 rounded-xl bg-gray-100 flex items-center justify-center flex-shrink-0 border border-gray-200">
                              <Car className="h-5 w-5 text-gray-300" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-gray-900 leading-tight">{product.name}</p>
                            <p className="text-xs text-gray-400 mt-0.5">{product.brand}</p>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="px-4 py-3">
                        <p className="text-xs font-medium text-gray-700">{product.category?.name || '—'}</p>
                        {product.subcategory?.name && (
                          <p className="text-[10px] text-gray-400 mt-0.5">{product.subcategory.name}</p>
                        )}
                      </td>

                      {/* Status badges */}
                      <td className="px-4 py-3">
                        {badges.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {badges.map(b => (
                              <span key={b.label} className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-semibold border ${b.cls}`}>
                                {b.label}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-[10px] text-gray-300 font-medium">Active</span>
                        )}
                      </td>

                      {/* Price */}
                      <td className="px-4 py-3">
                        <p className="text-sm font-bold text-gray-900 whitespace-nowrap">{formatPrice(price)}</p>
                        {original && original > price && (
                          <p className="text-[10px] text-gray-400 line-through">{formatPrice(original)}</p>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3">
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => navigate(`/products/edit/${product.id}`)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gray-900 text-white text-xs font-semibold hover:bg-gray-700 transition-colors"
                          >
                            <Edit className="h-3 w-3" /> Edit
                          </button>
                          <button
                            onClick={() => setDeleteId(product.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 text-red-600 border border-red-200 text-xs font-semibold hover:bg-red-100 transition-colors"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-gray-400">
              <Car className="h-10 w-10 mb-3 opacity-30" />
              <p className="text-sm font-medium">No vehicles found</p>
              <p className="text-xs mt-1 opacity-70">Try adjusting your search or filters.</p>
            </div>
          )}
        </div>

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={filtered.length}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          onItemsPerPageChange={n => { setItemsPerPage(n); setCurrentPage(1) }}
        />
      </div>

      {/* Image lightbox */}
      {lightbox && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setLightbox(null)}>
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />
          <div className="relative max-w-4xl w-full animate-[fadeInUp_0.15s_ease-out]" onClick={e => e.stopPropagation()}>
            <button
              onClick={() => setLightbox(null)}
              className="absolute -top-10 right-0 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
            <img src={lightbox} alt="Vehicle" className="w-full max-h-[80vh] object-contain rounded-2xl shadow-2xl" />
          </div>
        </div>
      )}

      {/* Delete confirmation modal */}
      {deleteId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setDeleteId(null)}>
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
          <div
            className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 animate-[fadeInUp_0.15s_ease-out]"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-start gap-4">
              <div className="p-2.5 bg-red-50 rounded-xl flex-shrink-0">
                <Trash2 className="h-5 w-5 text-red-500" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-gray-900">Delete Vehicle</h3>
                <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                  This will permanently remove the vehicle and all its data. This action cannot be undone.
                </p>
              </div>
            </div>
            <div className="flex gap-2 mt-5">
              <button
                onClick={() => setDeleteId(null)}
                className="flex-1 py-2 text-xs font-semibold rounded-xl border border-gray-200 bg-gray-50 text-gray-600 hover:bg-gray-100 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="flex-1 py-2 text-xs font-semibold rounded-xl bg-red-600 text-white hover:bg-red-700 transition-colors"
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

export default Products
