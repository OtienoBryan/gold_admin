import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { Lock, Mail, AlertCircle } from 'lucide-react'

const parseError = (err: unknown): string => {
  const raw = err instanceof Error ? err.message : String(err)
  try {
    const json = JSON.parse(raw.replace(/^HTTP error! status: \d+ - /, ''))
    return json.message || raw
  } catch {
    return raw.replace(/^HTTP error! status: \d+ - /, '')
  }
}

const Login: React.FC = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [logoError, setLogoError] = useState(false)
  const { login } = useAuth()

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      await login(formData.email, formData.password)
    } catch (err) {
      setError(parseError(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-md w-full space-y-8 p-8">
        <div className="admin-card rounded-2xl shadow-2xl p-8">
          <div className="text-center">
            {/* Logo */}
            <div className="mb-6 flex justify-center">
              {logoError ? (
                <div className="h-20 w-20 bg-black rounded-xl flex items-center justify-center text-yellow-400 text-2xl font-bold shadow-lg">
                  GS
                </div>
              ) : (
                <div className="bg-black rounded-2xl p-4 shadow-lg">
                  <img
                    src="/logo-gold-standard-cars.png"
                    alt="Gold Standard Cars"
                    className="h-20 w-auto object-contain"
                    onError={() => setLogoError(true)}
                  />
                </div>
              )}
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Gold Standard Cars</h2>
          </div>
          
          <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
            {error && (
              <div className="flex items-start gap-2.5 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
                <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
            
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  className="admin-input w-full pl-10 pr-4 py-3 rounded-lg focus:outline-none"
                  placeholder="Email Address"
                  value={formData.email}
                  onChange={handleChange}
                />
              </div>
            </div>
            
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  className="admin-input w-full pl-10 pr-4 py-3 rounded-lg focus:outline-none"
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={handleChange}
                />
              </div>
            </div>
            
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-lg bg-black hover:bg-gray-900 active:scale-[0.98] text-white font-semibold focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

        </div>
      </div>
    </div>
  )
}

export default Login
