import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { adminApiService } from '../services/api'
import { Lock, Eye, EyeOff, CheckCircle, AlertCircle } from 'lucide-react'

const inputCls = 'w-full px-3 py-2 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-900/10 focus:border-gray-400 transition pr-10'

interface PwFieldProps {
  label: string
  name: string
  value: string
  visible: boolean
  required?: boolean
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  onToggle: () => void
}

const PasswordField: React.FC<PwFieldProps> = ({ label, name, value, visible, required, onChange, onToggle }) => (
  <div>
    <label className="block text-xs font-semibold text-gray-700 mb-1.5">{label}</label>
    <div className="relative">
      <input
        type={visible ? 'text' : 'password'}
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        minLength={name === 'currentPassword' ? undefined : 6}
        className={inputCls}
      />
      <button
        type="button"
        onClick={onToggle}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
      >
        {visible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
      </button>
    </div>
  </div>
)

const Settings: React.FC = () => {
  const { user } = useAuth()

  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [show, setShow] = useState({ current: false, newPw: false, confirm: false })
  const [saving, setSaving] = useState(false)
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(p => ({ ...p, [e.target.name]: e.target.value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setResult(null)

    if (form.newPassword.length < 6) {
      setResult({ ok: false, msg: 'New password must be at least 6 characters.' })
      return
    }
    if (form.newPassword !== form.confirmPassword) {
      setResult({ ok: false, msg: 'New passwords do not match.' })
      return
    }

    setSaving(true)
    try {
      await adminApiService.changePassword(form.currentPassword, form.newPassword)
      setResult({ ok: true, msg: 'Password changed successfully.' })
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
    } catch (err: any) {
      setResult({ ok: false, msg: err?.message || 'Failed to change password. Check your current password.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4 max-w-xl">

      {/* Profile card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">Account</h3>
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-gray-900 text-white flex items-center justify-center text-sm font-bold flex-shrink-0">
            {user?.firstName?.[0]}{user?.lastName?.[0]}
          </div>
          <div>
            <p className="text-sm font-bold text-gray-900">{user?.firstName} {user?.lastName}</p>
            <p className="text-xs text-gray-400 mt-0.5">{user?.email}</p>
            <span className="inline-flex items-center mt-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border bg-purple-50 text-purple-700 border-purple-200 capitalize">
              {(user as any)?.role || 'admin'}
            </span>
          </div>
        </div>
      </div>

      {/* Change password card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        <div className="flex items-center gap-2 mb-5">
          <div className="p-1.5 bg-gray-100 rounded-lg">
            <Lock className="h-4 w-4 text-gray-600" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-900">Change Password</h3>
            <p className="text-xs text-gray-400">Update your login password</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <PasswordField label="Current Password" name="currentPassword" value={form.currentPassword} visible={show.current} required onChange={handleChange} onToggle={() => setShow(p => ({ ...p, current: !p.current }))} />
          <PasswordField label="New Password" name="newPassword" value={form.newPassword} visible={show.newPw} required onChange={handleChange} onToggle={() => setShow(p => ({ ...p, newPw: !p.newPw }))} />
          <PasswordField label="Confirm New Password" name="confirmPassword" value={form.confirmPassword} visible={show.confirm} required onChange={handleChange} onToggle={() => setShow(p => ({ ...p, confirm: !p.confirm }))} />

          {result && (
            <div className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium border ${
              result.ok
                ? 'bg-green-50 text-green-700 border-green-200'
                : 'bg-red-50 text-red-700 border-red-200'
            }`}>
              {result.ok
                ? <CheckCircle className="h-3.5 w-3.5 flex-shrink-0" />
                : <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />}
              {result.msg}
            </div>
          )}

          <div className="pt-1">
            <button
              type="submit"
              disabled={saving}
              className="w-full py-2 text-sm font-semibold rounded-xl bg-gray-900 text-white hover:bg-gray-700 transition-colors disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>

    </div>
  )
}

export default Settings
