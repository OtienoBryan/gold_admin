import { useState, useEffect } from 'react'
import { adminApiService, Review } from '../services/api'
import { Check, X, Trash2, Search, Star, MessageSquare } from 'lucide-react'
import Pagination from '../components/ui/Pagination'

const statusStyles: Record<Review['status'], string> = {
  pending: 'bg-amber-100 text-amber-800',
  approved: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
}

const Reviews: React.FC = () => {
  const [reviews, setReviews] = useState<Review[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | Review['status']>('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const reviewsData = await adminApiService.getReviews()
      setReviews(reviewsData)
    } catch (error) {
      console.error('Error loading reviews:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async (id: number) => {
    try {
      await adminApiService.approveReview(id)
      loadData()
    } catch (error) {
      console.error('Error approving review:', error)
    }
  }

  const handleReject = async (id: number) => {
    try {
      await adminApiService.rejectReview(id)
      loadData()
    } catch (error) {
      console.error('Error rejecting review:', error)
    }
  }

  const handleDelete = async (id: number) => {
    if (confirm('Are you sure you want to delete this review?')) {
      try {
        await adminApiService.deleteReview(id)
        loadData()
      } catch (error) {
        console.error('Error deleting review:', error)
      }
    }
  }

  const filteredReviews = reviews.filter(review => {
    const normalizedSearch = searchTerm.toLowerCase()
    const matchesSearch =
      review.customerName.toLowerCase().includes(normalizedSearch) ||
      review.comment.toLowerCase().includes(normalizedSearch) ||
      (review.product?.name && review.product.name.toLowerCase().includes(normalizedSearch))
    const matchesStatus = statusFilter === 'all' || review.status === statusFilter
    return matchesSearch && matchesStatus
  })

  // Pagination logic
  const totalPages = Math.ceil(filteredReviews.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const paginatedReviews = filteredReviews.slice(startIndex, endIndex)

  const handlePageChange = (page: number) => {
    setCurrentPage(page)
  }

  const handleItemsPerPageChange = (newItemsPerPage: number) => {
    setItemsPerPage(newItemsPerPage)
    setCurrentPage(1)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Reviews</h1>
          <p className="text-sm text-slate-500">Moderate customer product reviews before they go live.</p>
        </div>
      </div>

      <div className="admin-card rounded-3xl p-4 shadow-lg">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by customer, product, or comment..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="admin-input w-full rounded-2xl border-slate-200 bg-white px-9 py-2.5 text-sm focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="admin-input rounded-2xl border-slate-200 bg-white px-3 py-2.5 text-sm focus:outline-none"
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      <div className="table-container">
        <div className="table-header flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="table-title">Product Reviews</h3>
            <p className="table-subtitle">Approve, reject, or remove submitted reviews.</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="admin-table w-full">
            <thead>
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.12em] text-slate-700">Product</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.12em] text-slate-700">Customer</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.12em] text-slate-700">Rating</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.12em] text-slate-700">Review</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.12em] text-slate-700">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.12em] text-slate-700">Submitted</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.12em] text-slate-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedReviews.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-500">
                    <MessageSquare className="mx-auto mb-3 h-12 w-12 text-slate-300" />
                    <p>No reviews match your filters.</p>
                  </td>
                </tr>
              ) : (
                paginatedReviews.map((review) => (
                  <tr key={review.id} className="border-b border-slate-100 hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-4 text-sm text-slate-700">{review.product?.name || `#${review.productId}`}</td>
                    <td className="px-4 py-4">
                      <div className="space-y-0.5">
                        <p className="text-sm font-semibold text-slate-900">{review.customerName}</p>
                        {review.customerEmail && (
                          <p className="text-xs text-slate-500">{review.customerEmail}</p>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-0.5">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`h-3.5 w-3.5 ${i < review.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`}
                          />
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="space-y-1 max-w-[20rem]">
                        {review.title && <p className="text-sm font-semibold text-slate-900">{review.title}</p>}
                        <p className="text-xs text-slate-500 truncate">{review.comment}</p>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyles[review.status]}`}>
                        {review.status}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-sm text-slate-600">{formatDate(review.createdAt)}</td>
                    <td className="px-4 py-4">
                      <div className="flex flex-wrap gap-2">
                        {review.status !== 'approved' && (
                          <button
                            onClick={() => handleApprove(review.id)}
                            className="action-button view text-xs px-3 py-1.5"
                            title="Approve"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {review.status !== 'rejected' && (
                          <button
                            onClick={() => handleReject(review.id)}
                            className="action-button edit text-xs px-3 py-1.5"
                            title="Reject"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(review.id)}
                          className="action-button delete text-xs px-3 py-1.5"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {filteredReviews.length > 0 && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={filteredReviews.length}
            itemsPerPage={itemsPerPage}
            onPageChange={handlePageChange}
            onItemsPerPageChange={handleItemsPerPageChange}
          />
        )}
      </div>
    </div>
  )
}

export default Reviews
