import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { adminApiService, Blog } from '../services/api'
import { ArrowLeft, Edit, Trash2, Calendar, User, Link as LinkIcon } from 'lucide-react'

const BlogView: React.FC = () => {
  const navigate  = useNavigate()
  const { id }    = useParams<{ id: string }>()
  const [blog, setBlog]       = useState<Blog | null>(null)
  const [loading, setLoading] = useState(true)
  const [showDelete, setShowDelete] = useState(false)

  useEffect(() => { if (id) loadBlog() }, [id])

  const loadBlog = async () => {
    try {
      setLoading(true)
      setBlog(await adminApiService.getBlogById(parseInt(id!)))
    } catch (error) {
      console.error('Error loading blog:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    try {
      await adminApiService.deleteBlog(parseInt(id!))
      navigate('/blogs')
    } catch (error) {
      console.error('Error deleting blog:', error)
    }
  }

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-400" />
    </div>
  )

  if (!blog) return (
    <div className="flex flex-col items-center justify-center py-20 text-gray-400">
      <p className="text-sm font-medium">Blog post not found</p>
      <button onClick={() => navigate('/blogs')} className="mt-4 text-xs text-gray-600 underline">Back to Blogs</button>
    </div>
  )

  return (
    <div className="max-w-3xl mx-auto space-y-4">

      {/* Top bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/blogs')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Blogs
        </button>
        <div className="flex gap-2">
          <button
            onClick={() => navigate(`/blogs/edit/${blog.id}`)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-900 text-white text-xs font-semibold hover:bg-gray-700 transition-colors"
          >
            <Edit className="h-3.5 w-3.5" /> Edit
          </button>
          <button
            onClick={() => setShowDelete(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-50 text-red-600 border border-red-200 text-xs font-semibold hover:bg-red-100 transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </button>
        </div>
      </div>

      {/* Article card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">

        {/* Cover image */}
        {blog.featuredImage && (
          <div className="w-full bg-gray-100">
            <img src={blog.featuredImage} alt={blog.title} className="w-full max-h-[480px] object-contain" />
          </div>
        )}

        <div className="p-6 sm:p-8 space-y-6">

          {/* Title + status */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl font-bold text-gray-900 leading-snug">{blog.title}</h1>
              {blog.excerpt && (
                <p className="mt-2 text-sm text-gray-500 leading-relaxed">{blog.excerpt}</p>
              )}
            </div>
            <span className={`flex-shrink-0 inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-1 rounded-full border ${
              blog.isPublished
                ? 'bg-green-50 text-green-700 border-green-200'
                : 'bg-amber-50 text-amber-700 border-amber-200'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${blog.isPublished ? 'bg-green-500' : 'bg-amber-400'}`} />
              {blog.isPublished ? 'Published' : 'Draft'}
            </span>
          </div>

          {/* Meta row */}
          <div className="flex flex-wrap gap-4 py-4 border-y border-gray-100">
            {blog.author && (
              <div className="flex items-center gap-1.5 text-xs text-gray-500">
                <User className="h-3.5 w-3.5 text-gray-400" />
                <span className="font-medium text-gray-700">{blog.author}</span>
              </div>
            )}
            <div className="flex items-center gap-1.5 text-xs text-gray-500">
              <Calendar className="h-3.5 w-3.5 text-gray-400" />
              Published {formatDate(blog.createdAt)}
            </div>
            {blog.updatedAt !== blog.createdAt && (
              <div className="flex items-center gap-1.5 text-xs text-gray-400">
                Updated {formatDate(blog.updatedAt)}
              </div>
            )}
            {blog.slug && (
              <div className="flex items-center gap-1.5 text-xs text-gray-400">
                <LinkIcon className="h-3.5 w-3.5" />
                <span className="font-mono">{blog.slug}</span>
              </div>
            )}
          </div>

          {/* Tags */}
          {blog.tags && blog.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {blog.tags.map((tag, i) => (
                <span key={i} className="text-[10px] font-semibold px-2.5 py-1 rounded-lg bg-gray-100 text-gray-600 border border-gray-200">
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Content */}
          <div
            className="blog-content prose prose-sm max-w-none text-gray-800"
            dangerouslySetInnerHTML={{ __html: blog.content }}
          />
        </div>
      </div>

      {/* Delete confirmation modal */}
      {showDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setShowDelete(false)}>
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 animate-[fadeInUp_0.15s_ease-out]" onClick={e => e.stopPropagation()}>
            <div className="flex items-start gap-4">
              <div className="p-2.5 bg-red-50 rounded-xl flex-shrink-0">
                <Trash2 className="h-5 w-5 text-red-500" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-gray-900">Delete Blog Post</h3>
                <p className="text-xs text-gray-500 mt-1 leading-relaxed">This will permanently remove "<span className="font-semibold text-gray-700">{blog.title}</span>" and cannot be undone.</p>
              </div>
            </div>
            <div className="flex gap-2 mt-5">
              <button onClick={() => setShowDelete(false)} className="flex-1 py-2 text-xs font-semibold rounded-xl border border-gray-200 bg-gray-50 text-gray-600 hover:bg-gray-100 transition-colors">
                Cancel
              </button>
              <button onClick={handleDelete} className="flex-1 py-2 text-xs font-semibold rounded-xl bg-red-600 text-white hover:bg-red-700 transition-colors">
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .blog-content h1, .blog-content h2, .blog-content h3,
        .blog-content h4, .blog-content h5, .blog-content h6 {
          font-weight: 700; margin-top: 1.5em; margin-bottom: 0.5em; color: #111827;
        }
        .blog-content h1 { font-size: 1.75em; }
        .blog-content h2 { font-size: 1.4em; }
        .blog-content h3 { font-size: 1.15em; }
        .blog-content p  { margin-bottom: 1em; line-height: 1.75; }
        .blog-content ul, .blog-content ol { margin-left: 1.5em; margin-bottom: 1em; }
        .blog-content li { margin-bottom: 0.4em; }
        .blog-content strong { font-weight: 700; }
        .blog-content em    { font-style: italic; }
        .blog-content a     { color: #2563eb; text-decoration: underline; }
        .blog-content img   { max-width: 100%; height: auto; border-radius: 0.75rem; margin: 1.25em 0; }
        .blog-content blockquote {
          border-left: 3px solid #e5e7eb; padding-left: 1em;
          margin: 1.25em 0; font-style: italic; color: #6b7280;
        }
        .blog-content pre {
          background: #f9fafb; border: 1px solid #e5e7eb;
          border-radius: 0.75rem; padding: 1em; overflow-x: auto;
          font-size: 0.85em; margin-bottom: 1em;
        }
        .blog-content code { background: #f3f4f6; padding: 0.15em 0.4em; border-radius: 0.3em; font-size: 0.85em; }
      `}</style>
    </div>
  )
}

export default BlogView
