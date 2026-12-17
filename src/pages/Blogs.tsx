import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { adminApiService, Blog } from '../services/api'
import { Plus, Edit, Trash2, Search, Eye, FileText } from 'lucide-react'
import Pagination from '../components/ui/Pagination'

const Blogs: React.FC = () => {
  const navigate = useNavigate()
  const [blogs, setBlogs]             = useState<Blog[]>([])
  const [loading, setLoading]         = useState(true)
  const [searchTerm, setSearchTerm]   = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)
  const [deleteId, setDeleteId]       = useState<number | null>(null)

  useEffect(() => { loadData() }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      setBlogs(await adminApiService.getBlogs())
    } catch (error) {
      console.error('Error loading blogs:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteId) return
    try {
      await adminApiService.deleteBlog(deleteId)
      setDeleteId(null)
      loadData()
    } catch (error) {
      console.error('Error deleting blog:', error)
    }
  }

  const filtered = blogs.filter(b => {
    const q = searchTerm.toLowerCase()
    const matchSearch = b.title.toLowerCase().includes(q) ||
      (b.author || '').toLowerCase().includes(q) ||
      (b.content || '').toLowerCase().includes(q)
    const matchStatus = statusFilter === 'all' ||
      (statusFilter === 'published' && b.isPublished) ||
      (statusFilter === 'draft' && !b.isPublished)
    return matchSearch && matchStatus
  })

  const totalPages = Math.ceil(filtered.length / itemsPerPage)
  const paginated  = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)

  useEffect(() => { setCurrentPage(1) }, [searchTerm, statusFilter])

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-400" />
    </div>
  )

  return (
    <div className="space-y-4">

      {/* Header */}
      <div className="flex items-center justify-end">
        <button
          onClick={() => navigate('/blogs/new')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-900 text-white text-sm font-semibold hover:bg-gray-700 transition-colors shadow-sm"
        >
          <Plus className="h-4 w-4" /> New Blog
        </button>
      </div>

      {/* Search + filter */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by title, author or content…"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-900/10 focus:border-gray-400 transition"
            />
          </div>
          <div className="flex gap-1.5">
            {(['all', 'published', 'draft'] as const).map(f => (
              <button
                key={f}
                onClick={() => setStatusFilter(f)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold capitalize transition-colors border ${
                  statusFilter === f
                    ? f === 'published' ? 'bg-green-600 text-white border-green-700'
                      : f === 'draft' ? 'bg-amber-500 text-white border-amber-600'
                      : 'bg-gray-900 text-white border-gray-900'
                    : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
        <p className="text-xs text-gray-400">{filtered.length} of {blogs.length} posts</p>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-900">Blog Posts</h3>
          <span className="text-xs text-gray-400">{filtered.length} post{filtered.length !== 1 ? 's' : ''}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-gray-50">
                <th className="px-5 py-2.5 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-wider border-b border-gray-200">Post</th>
                <th className="px-5 py-2.5 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-wider border-b border-gray-200">Author</th>
                <th className="px-5 py-2.5 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-wider border-b border-gray-200">Status</th>
                <th className="px-5 py-2.5 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-wider border-b border-gray-200">Tags</th>
                <th className="px-5 py-2.5 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-wider border-b border-gray-200">Date</th>
                <th className="px-5 py-2.5 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-wider border-b border-gray-200">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-16 text-center">
                    <FileText className="h-10 w-10 mx-auto text-gray-200 mb-3" />
                    <p className="text-sm font-medium text-gray-500">No blog posts found</p>
                    <p className="text-xs text-gray-400 mt-1">{searchTerm ? 'Try different search terms.' : 'Create your first blog post.'}</p>
                  </td>
                </tr>
              ) : paginated.map(blog => (
                <tr key={blog.id} className="hover:bg-gray-50/60 transition-colors border-b border-gray-200">
                  {/* Post */}
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      {(blog as any).coverImage ? (
                        <img src={(blog as any).coverImage} alt={blog.title} className="w-12 h-9 object-cover rounded-lg flex-shrink-0 border border-gray-200" />
                      ) : (
                        <div className="w-12 h-9 rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center flex-shrink-0">
                          <FileText className="h-4 w-4 text-gray-300" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-gray-900 leading-tight">{blog.title}</p>
                        {blog.excerpt && (
                          <p className="text-[10px] text-gray-400 mt-0.5 truncate max-w-[260px]">{blog.excerpt}</p>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Author */}
                  <td className="px-5 py-3">
                    <p className="text-xs font-medium text-gray-700">{blog.author || '—'}</p>
                  </td>

                  {/* Status */}
                  <td className="px-5 py-3">
                    <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-1 rounded-full border ${
                      blog.isPublished
                        ? 'bg-green-50 text-green-700 border-green-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${blog.isPublished ? 'bg-green-500' : 'bg-amber-400'}`} />
                      {blog.isPublished ? 'Published' : 'Draft'}
                    </span>
                  </td>

                  {/* Tags */}
                  <td className="px-5 py-3">
                    <div className="flex flex-wrap gap-1">
                      {blog.tags && blog.tags.length > 0 ? (
                        blog.tags.slice(0, 3).map((tag, i) => (
                          <span key={i} className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-gray-100 text-gray-600 border border-gray-200">
                            {tag}
                          </span>
                        ))
                      ) : (
                        <span className="text-[10px] text-gray-300">—</span>
                      )}
                    </div>
                  </td>

                  {/* Date */}
                  <td className="px-5 py-3 text-xs text-gray-400 whitespace-nowrap">
                    {formatDate(blog.createdAt)}
                  </td>

                  {/* Actions */}
                  <td className="px-5 py-3">
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => navigate(`/blogs/view/${blog.id}`)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 text-xs font-semibold transition-colors"
                        title="View"
                      >
                        <Eye className="h-3 w-3" />
                      </button>
                      <button
                        onClick={() => navigate(`/blogs/edit/${blog.id}`)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gray-900 text-white hover:bg-gray-700 text-xs font-semibold transition-colors"
                        title="Edit"
                      >
                        <Edit className="h-3 w-3" /> Edit
                      </button>
                      <button
                        onClick={() => setDeleteId(blog.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 text-xs font-semibold transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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

      {/* Delete confirmation modal */}
      {deleteId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setDeleteId(null)}>
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 animate-[fadeInUp_0.15s_ease-out]" onClick={e => e.stopPropagation()}>
            <div className="flex items-start gap-4">
              <div className="p-2.5 bg-red-50 rounded-xl flex-shrink-0">
                <Trash2 className="h-5 w-5 text-red-500" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-gray-900">Delete Blog Post</h3>
                <p className="text-xs text-gray-500 mt-1 leading-relaxed">This will permanently remove the post and cannot be undone.</p>
              </div>
            </div>
            <div className="flex gap-2 mt-5">
              <button onClick={() => setDeleteId(null)} className="flex-1 py-2 text-xs font-semibold rounded-xl border border-gray-200 bg-gray-50 text-gray-600 hover:bg-gray-100 transition-colors">
                Cancel
              </button>
              <button onClick={handleDelete} className="flex-1 py-2 text-xs font-semibold rounded-xl bg-red-600 text-white hover:bg-red-700 transition-colors">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}

export default Blogs
