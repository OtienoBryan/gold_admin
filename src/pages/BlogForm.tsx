import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { adminApiService } from '../services/api'
import { ArrowLeft, X } from 'lucide-react'
import CloudinaryUpload from '../components/CloudinaryUpload'
import { CloudinaryUploadResult } from '../services/cloudinary'
import RichTextEditor from '../components/RichTextEditor'

const BlogForm: React.FC = () => {
  const navigate  = useNavigate()
  const { id }    = useParams<{ id: string }>()
  const isEditing = !!id

  const [loading, setLoading] = useState(true)
  const [saving, setSaving]   = useState(false)
  const [uploadedImage, setUploadedImage] = useState<CloudinaryUploadResult | null>(null)
  const [tagInput, setTagInput] = useState('')
  const [formData, setFormData] = useState({
    title: '', content: '', excerpt: '', featuredImage: '',
    isPublished: false, author: '', tags: [] as string[], slug: '',
  })

  useEffect(() => {
    if (isEditing && id) loadBlog()
    else setLoading(false)
  }, [id])

  const loadBlog = async () => {
    try {
      setLoading(true)
      const blog = await adminApiService.getBlogById(parseInt(id!))
      if (blog) {
        setFormData({
          title: blog.title || '', content: blog.content || '',
          excerpt: blog.excerpt || '', featuredImage: blog.featuredImage || '',
          isPublished: blog.isPublished || false, author: blog.author || '',
          tags: blog.tags || [], slug: blog.slug || '',
        })
        if (blog.featuredImage) {
          setUploadedImage({
            public_id: blog.featuredImage.split('/').pop()?.split('.')[0] || '',
            secure_url: blog.featuredImage, width: 0, height: 0, format: 'jpg', bytes: 0,
          })
        }
      }
    } catch (error) {
      console.error('Error loading blog:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target
    const checked = (e.target as HTMLInputElement).checked
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
  }

  const handleImageUpload = (result: CloudinaryUploadResult) => {
    setUploadedImage(result)
    setFormData(prev => ({ ...prev, featuredImage: result.secure_url }))
  }

  const handleAddTag = () => {
    const tag = tagInput.trim()
    if (tag && !formData.tags.includes(tag)) {
      setFormData(prev => ({ ...prev, tags: [...prev.tags, tag] }))
      setTagInput('')
    }
  }

  const handleRemoveTag = (tag: string) =>
    setFormData(prev => ({ ...prev, tags: prev.tags.filter(t => t !== tag) }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.content.replace(/<[^>]*>/g, '').trim()) {
      alert('Please enter some content for the blog post.')
      return
    }
    setSaving(true)
    try {
      if (isEditing && id) await adminApiService.updateBlog(parseInt(id), formData)
      else await adminApiService.createBlog(formData)
      navigate('/blogs')
    } catch (error) {
      console.error('Error saving blog:', error)
      alert('Error saving blog. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-400" />
    </div>
  )

  return (
    <div className="space-y-5">

      {/* Top bar */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/blogs')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Blogs
        </button>
        <div className="flex items-center gap-2">
          <span className={`text-[10px] font-semibold px-2.5 py-1 rounded-full border ${
            formData.isPublished
              ? 'bg-green-50 text-green-700 border-green-200'
              : 'bg-amber-50 text-amber-700 border-amber-200'
          }`}>
            {formData.isPublished ? 'Published' : 'Draft'}
          </span>
          <button
            type="button"
            onClick={() => navigate('/blogs')}
            className="px-4 py-2 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-gray-600 hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            form="blog-form"
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-gray-900 text-white text-xs font-semibold hover:bg-gray-700 transition-colors disabled:opacity-50"
          >
            {saving ? 'Saving…' : isEditing ? 'Save Changes' : 'Publish Post'}
          </button>
        </div>
      </div>

      <form id="blog-form" onSubmit={handleSubmit} className="grid gap-5 xl:grid-cols-[1fr_320px]">

        {/* Left column — main content */}
        <div className="space-y-4">

          {/* Title */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              required
              placeholder="Blog post title…"
              className="w-full text-xl font-bold text-gray-900 placeholder-gray-300 border-none outline-none bg-transparent"
            />
            <div className="mt-3 pt-3 border-t border-gray-100">
              <input
                type="text"
                name="slug"
                value={formData.slug}
                onChange={handleInputChange}
                placeholder="url-slug (leave blank to auto-generate)"
                className="w-full text-xs text-gray-400 placeholder-gray-300 border-none outline-none bg-transparent font-mono"
              />
            </div>
          </div>

          {/* Excerpt */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Excerpt</label>
            <textarea
              name="excerpt"
              value={formData.excerpt}
              onChange={handleInputChange}
              rows={3}
              placeholder="Short summary shown in blog listings and preview cards…"
              className="w-full text-sm text-gray-700 placeholder-gray-300 border-none outline-none bg-transparent resize-none"
            />
          </div>

          {/* Content editor */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Content *</label>
            <RichTextEditor
              value={formData.content}
              onChange={value => setFormData(prev => ({ ...prev, content: value }))}
              placeholder="Write your blog content here…"
            />
          </div>
        </div>

        {/* Right column — sidebar */}
        <aside className="space-y-4">

          {/* Publish settings */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Settings</h3>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">Author</label>
              <input
                type="text"
                name="author"
                value={formData.author}
                onChange={handleInputChange}
                placeholder="Author name"
                className="w-full px-3 py-2 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-900/10 focus:border-gray-400 transition"
              />
            </div>

            <label className="flex items-center justify-between gap-3 cursor-pointer select-none py-1">
              <span className="text-xs font-semibold text-gray-700">Publish immediately</span>
              <div className="relative flex-shrink-0">
                <input type="checkbox" name="isPublished" checked={formData.isPublished} onChange={handleInputChange} className="sr-only" />
                <div className={`w-10 h-5 rounded-full transition-colors ${formData.isPublished ? 'bg-gray-900' : 'bg-gray-300'}`}>
                  <div className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${formData.isPublished ? 'translate-x-5' : ''}`} />
                </div>
              </div>
            </label>
          </div>

          {/* Featured image */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-3">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Featured Image</h3>
            {uploadedImage ? (
              <div className="relative rounded-xl overflow-hidden border border-gray-200">
                <img src={uploadedImage.secure_url} alt="Featured" className="w-full object-cover" />
                <button
                  type="button"
                  onClick={() => { setUploadedImage(null); setFormData(prev => ({ ...prev, featuredImage: '' })) }}
                  className="absolute top-2 right-2 p-1 rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <CloudinaryUpload onUpload={handleImageUpload} />
            )}
          </div>

          {/* Tags */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-3">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Tags</h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={tagInput}
                onChange={e => setTagInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddTag() } }}
                placeholder="Add a tag…"
                className="flex-1 px-3 py-2 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-900/10 focus:border-gray-400 transition"
              />
              <button
                type="button"
                onClick={handleAddTag}
                className="px-3 py-2 rounded-xl bg-gray-900 text-white text-xs font-semibold hover:bg-gray-700 transition-colors"
              >
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {formData.tags.length > 0 ? formData.tags.map((tag, i) => (
                <span key={i} className="inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-1 rounded-lg bg-gray-100 text-gray-600 border border-gray-200">
                  {tag}
                  <button type="button" onClick={() => handleRemoveTag(tag)} className="text-gray-400 hover:text-gray-700 transition-colors leading-none">×</button>
                </span>
              )) : (
                <p className="text-xs text-gray-300">No tags added yet.</p>
              )}
            </div>
          </div>
        </aside>
      </form>
    </div>
  )
}

export default BlogForm
