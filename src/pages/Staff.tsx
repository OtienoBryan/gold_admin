import { useState, useEffect } from 'react'
import { adminApiService, Staff } from '../services/api'
import { Search, Edit, Trash2, UserCheck, UserX, Mail, Phone, Shield, Plus, X, Lock, ChevronDown } from 'lucide-react'
import Pagination from '../components/ui/Pagination'

type FormData = { email: string; password: string; firstName: string; lastName: string; phone: string; role: 'admin' | 'manager' | 'staff'; isActive: boolean }
const emptyForm: FormData = { email: '', password: '', firstName: '', lastName: '', phone: '', role: 'staff', isActive: true }

const roleConfig = {
  admin:   { label: 'Admin',   cls: 'bg-purple-50 text-purple-700 border-purple-200' },
  manager: { label: 'Manager', cls: 'bg-blue-50 text-blue-700 border-blue-200'       },
  staff:   { label: 'Staff',   cls: 'bg-gray-100 text-gray-600 border-gray-200'      },
}

const inputCls = 'w-full px-3 py-2 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-900/10 focus:border-gray-400 transition'

const StaffPage: React.FC = () => {
  const [staff, setStaff]               = useState<Staff[]>([])
  const [loading, setLoading]           = useState(true)
  const [searchTerm, setSearchTerm]     = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [roleFilter, setRoleFilter]     = useState('')
  const [currentPage, setCurrentPage]   = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)

  const [showAdd, setShowAdd]       = useState(false)
  const [editTarget, setEditTarget] = useState<Staff | null>(null)
  const [deleteId, setDeleteId]     = useState<number | null>(null)
  const [toggleTarget, setToggleTarget] = useState<Staff | null>(null)
  const [formData, setFormData]     = useState<FormData>(emptyForm)
  const [showPw, setShowPw]         = useState(false)

  useEffect(() => { loadData() }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      setStaff(await adminApiService.getStaff())
    } catch (e) { console.error(e) }
    finally { setLoading(false) }
  }

  const openAdd  = () => { setFormData(emptyForm); setShowPw(false); setShowAdd(true) }
  const openEdit = (s: Staff) => {
    setFormData({ email: s.email, password: '', firstName: s.firstName, lastName: s.lastName, phone: s.phone || '', role: s.role, isActive: s.isActive })
    setShowPw(false)
    setEditTarget(s)
  }
  const closeModals = () => { setShowAdd(false); setEditTarget(null); setFormData(emptyForm) }

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    try { await adminApiService.createStaff(formData); closeModals(); loadData() }
    catch (e) { console.error(e); alert('Error creating staff member.') }
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editTarget) return
    try {
      const data: any = { firstName: formData.firstName, lastName: formData.lastName, phone: formData.phone, role: formData.role, isActive: formData.isActive }
      if (formData.password) data.password = formData.password
      await adminApiService.updateStaff(editTarget.id, data)
      closeModals(); loadData()
    } catch (e) { console.error(e); alert('Error updating staff member.') }
  }

  const handleDelete = async () => {
    if (!deleteId) return
    try { await adminApiService.deleteStaff(deleteId); setDeleteId(null); loadData() }
    catch (e) { console.error(e) }
  }

  const handleToggle = async () => {
    if (!toggleTarget) return
    try { await adminApiService.toggleStaffStatus(toggleTarget.id); setToggleTarget(null); loadData() }
    catch (e) { console.error(e) }
  }

  const filtered = staff.filter(s => {
    const q = searchTerm.toLowerCase()
    const matchSearch = s.firstName.toLowerCase().includes(q) || s.lastName.toLowerCase().includes(q) || s.email.toLowerCase().includes(q)
    const matchStatus = !statusFilter || (statusFilter === 'active' ? s.isActive : !s.isActive)
    const matchRole   = !roleFilter || s.role === roleFilter
    return matchSearch && matchStatus && matchRole
  })

  const totalPages = Math.ceil(filtered.length / itemsPerPage)
  const paginated  = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)

  useEffect(() => { setCurrentPage(1) }, [searchTerm, statusFilter, roleFilter])

  const formatDate = (d: string) => new Date(d).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-400" />
    </div>
  )

  const StaffForm = ({ onSubmit, isEdit }: { onSubmit: (e: React.FormEvent) => void; isEdit: boolean }) => (
    <form onSubmit={onSubmit} className="p-6 space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1.5">First Name *</label>
          <input type="text" value={formData.firstName} onChange={e => setFormData(p => ({ ...p, firstName: e.target.value }))} className={inputCls} required />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1.5">Last Name *</label>
          <input type="text" value={formData.lastName} onChange={e => setFormData(p => ({ ...p, lastName: e.target.value }))} className={inputCls} required />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-gray-700 mb-1.5">Email *</label>
        <input type="email" value={formData.email} onChange={e => setFormData(p => ({ ...p, email: e.target.value }))} className={inputCls + (isEdit ? ' opacity-60' : '')} required disabled={isEdit} />
        {isEdit && <p className="text-[10px] text-gray-400 mt-1">Email cannot be changed</p>}
      </div>

      <div>
        <label className="block text-xs font-semibold text-gray-700 mb-1.5">{isEdit ? 'New Password (leave blank to keep)' : 'Password *'}</label>
        <div className="relative">
          <input type={showPw ? 'text' : 'password'} value={formData.password} onChange={e => setFormData(p => ({ ...p, password: e.target.value }))} className={inputCls + ' pr-10'} required={!isEdit} minLength={6} />
          <button type="button" onClick={() => setShowPw(p => !p)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
            <Lock className="h-3.5 w-3.5" />
          </button>
        </div>
        <p className="text-[10px] text-gray-400 mt-1">Minimum 6 characters</p>
      </div>

      <div>
        <label className="block text-xs font-semibold text-gray-700 mb-1.5">Phone</label>
        <input type="tel" value={formData.phone} onChange={e => setFormData(p => ({ ...p, phone: e.target.value }))} placeholder="Optional" className={inputCls} />
      </div>

      <div>
        <label className="block text-xs font-semibold text-gray-700 mb-1.5">Role *</label>
        <div className="relative">
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
          <select value={formData.role} onChange={e => setFormData(p => ({ ...p, role: e.target.value as any }))} className={inputCls + ' appearance-none pr-8'} required>
            <option value="staff">Staff</option>
            <option value="manager">Manager</option>
            <option value="admin">Admin</option>
          </select>
        </div>
      </div>

      {isEdit && (
        <label className="flex items-center justify-between cursor-pointer select-none py-1">
          <span className="text-xs font-semibold text-gray-700">Active Account</span>
          <div className="relative flex-shrink-0">
            <input type="checkbox" checked={formData.isActive} onChange={e => setFormData(p => ({ ...p, isActive: e.target.checked }))} className="sr-only" />
            <div className={`w-10 h-5 rounded-full transition-colors ${formData.isActive ? 'bg-gray-900' : 'bg-gray-300'}`}>
              <div className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${formData.isActive ? 'translate-x-5' : ''}`} />
            </div>
          </div>
        </label>
      )}

      <div className="flex gap-2 pt-1">
        <button type="button" onClick={closeModals} className="flex-1 py-2 text-xs font-semibold rounded-xl border border-gray-200 bg-gray-50 text-gray-600 hover:bg-gray-100 transition-colors">Cancel</button>
        <button type="submit" className="flex-1 py-2 text-xs font-semibold rounded-xl bg-gray-900 text-white hover:bg-gray-700 transition-colors">
          {isEdit ? 'Save Changes' : 'Add Staff'}
        </button>
      </div>
    </form>
  )

  return (
    <div className="space-y-4">

      {/* Header */}
      <div className="flex items-center justify-end">
        <button onClick={openAdd} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-900 text-white text-sm font-semibold hover:bg-gray-700 transition-colors shadow-sm">
          <Plus className="h-4 w-4" /> Add Staff
        </button>
      </div>

      {/* Search + filter bar */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input type="text" placeholder="Search by name or email…" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-full pl-9 pr-3 py-2 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-900/10 focus:border-gray-400 transition" />
          </div>
          <div className="relative sm:w-36">
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="w-full appearance-none pl-3 pr-8 py-2 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-900/10 transition">
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <div className="relative sm:w-36">
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
            <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)} className="w-full appearance-none pl-3 pr-8 py-2 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-gray-900/10 transition">
              <option value="">All Roles</option>
              <option value="admin">Admin</option>
              <option value="manager">Manager</option>
              <option value="staff">Staff</option>
            </select>
          </div>
        </div>
        <p className="text-xs text-gray-400">{filtered.length} of {staff.length} staff members</p>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-gray-900">Staff Members</h3>
          <span className="text-xs text-gray-400">{filtered.length} member{filtered.length !== 1 ? 's' : ''}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-gray-50">
                <th className="px-5 py-2.5 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-wider border-b border-gray-200">Member</th>
                <th className="px-5 py-2.5 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-wider border-b border-gray-200">Contact</th>
                <th className="px-5 py-2.5 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-wider border-b border-gray-200">Role</th>
                <th className="px-5 py-2.5 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-wider border-b border-gray-200">Status</th>
                <th className="px-5 py-2.5 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-wider border-b border-gray-200">Last Login</th>
                <th className="px-5 py-2.5 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-wider border-b border-gray-200">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-16 text-center">
                    <Shield className="h-10 w-10 mx-auto text-gray-200 mb-3" />
                    <p className="text-sm font-medium text-gray-500">No staff members found</p>
                    <p className="text-xs text-gray-400 mt-1">{searchTerm || statusFilter || roleFilter ? 'Try adjusting your filters.' : 'Add your first staff member.'}</p>
                  </td>
                </tr>
              ) : paginated.map(s => {
                const initials = s.firstName[0] + s.lastName[0]
                const role = roleConfig[s.role] || roleConfig.staff
                return (
                  <tr key={s.id} className="hover:bg-gray-50/60 transition-colors border-b border-gray-200">
                    {/* Member */}
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-gray-900 text-white flex items-center justify-center text-xs font-bold flex-shrink-0">
                          {initials.toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-900">{s.firstName} {s.lastName}</p>
                          <p className="text-[10px] text-gray-400">#{s.id}</p>
                        </div>
                      </div>
                    </td>

                    {/* Contact */}
                    <td className="px-5 py-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5">
                          <Mail className="h-3 w-3 text-gray-400 flex-shrink-0" />
                          <span className="text-xs text-gray-700 truncate max-w-[180px]">{s.email}</span>
                        </div>
                        {s.phone && (
                          <div className="flex items-center gap-1.5">
                            <Phone className="h-3 w-3 text-gray-400 flex-shrink-0" />
                            <span className="text-xs text-gray-500">{s.phone}</span>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Role */}
                    <td className="px-5 py-3">
                      <span className={`inline-flex items-center text-[10px] font-semibold px-2.5 py-1 rounded-full border ${role.cls}`}>
                        {role.label}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="px-5 py-3">
                      <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-1 rounded-full border ${
                        s.isActive ? 'bg-green-50 text-green-700 border-green-200' : 'bg-gray-100 text-gray-500 border-gray-200'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${s.isActive ? 'bg-green-500' : 'bg-gray-400'}`} />
                        {s.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>

                    {/* Last Login */}
                    <td className="px-5 py-3 text-xs text-gray-400 whitespace-nowrap">
                      {s.lastLogin ? formatDate(s.lastLogin) : '—'}
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-3">
                      <div className="flex gap-1.5">
                        <button onClick={() => openEdit(s)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gray-900 text-white text-xs font-semibold hover:bg-gray-700 transition-colors">
                          <Edit className="h-3 w-3" /> Edit
                        </button>
                        <button
                          onClick={() => setToggleTarget(s)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors border ${
                            s.isActive
                              ? 'bg-orange-50 text-orange-600 border-orange-200 hover:bg-orange-100'
                              : 'bg-green-50 text-green-600 border-green-200 hover:bg-green-100'
                          }`}
                        >
                          {s.isActive ? <UserX className="h-3 w-3" /> : <UserCheck className="h-3 w-3" />}
                          {s.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                        <button onClick={() => setDeleteId(s.id)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 text-xs font-semibold transition-colors">
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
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

      {/* Add modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={closeModals}>
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto animate-[fadeInUp_0.15s_ease-out]" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-bold text-gray-900">Add Staff Member</h2>
              <button onClick={closeModals} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 transition-colors"><X className="h-4 w-4" /></button>
            </div>
            <StaffForm onSubmit={handleAdd} isEdit={false} />
          </div>
        </div>
      )}

      {/* Edit modal */}
      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={closeModals}>
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto animate-[fadeInUp_0.15s_ease-out]" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="text-sm font-bold text-gray-900">Edit Staff Member</h2>
              <button onClick={closeModals} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 transition-colors"><X className="h-4 w-4" /></button>
            </div>
            <StaffForm onSubmit={handleUpdate} isEdit={true} />
          </div>
        </div>
      )}

      {/* Toggle status confirmation */}
      {toggleTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setToggleTarget(null)}>
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 animate-[fadeInUp_0.15s_ease-out]" onClick={e => e.stopPropagation()}>
            <div className="flex items-start gap-4">
              <div className={`p-2.5 rounded-xl flex-shrink-0 ${toggleTarget.isActive ? 'bg-orange-50' : 'bg-green-50'}`}>
                {toggleTarget.isActive ? <UserX className="h-5 w-5 text-orange-500" /> : <UserCheck className="h-5 w-5 text-green-500" />}
              </div>
              <div>
                <h3 className="text-sm font-bold text-gray-900">{toggleTarget.isActive ? 'Deactivate' : 'Activate'} Staff Member</h3>
                <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                  {toggleTarget.isActive
                    ? `${toggleTarget.firstName} ${toggleTarget.lastName} will lose access to the admin panel.`
                    : `${toggleTarget.firstName} ${toggleTarget.lastName} will regain access to the admin panel.`}
                </p>
              </div>
            </div>
            <div className="flex gap-2 mt-5">
              <button onClick={() => setToggleTarget(null)} className="flex-1 py-2 text-xs font-semibold rounded-xl border border-gray-200 bg-gray-50 text-gray-600 hover:bg-gray-100 transition-colors">Cancel</button>
              <button onClick={handleToggle} className={`flex-1 py-2 text-xs font-semibold rounded-xl text-white transition-colors ${toggleTarget.isActive ? 'bg-orange-500 hover:bg-orange-600' : 'bg-green-600 hover:bg-green-700'}`}>
                {toggleTarget.isActive ? 'Deactivate' : 'Activate'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      {deleteId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setDeleteId(null)}>
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 animate-[fadeInUp_0.15s_ease-out]" onClick={e => e.stopPropagation()}>
            <div className="flex items-start gap-4">
              <div className="p-2.5 bg-red-50 rounded-xl flex-shrink-0"><Trash2 className="h-5 w-5 text-red-500" /></div>
              <div>
                <h3 className="text-sm font-bold text-gray-900">Delete Staff Member</h3>
                <p className="text-xs text-gray-500 mt-1 leading-relaxed">This will permanently remove the staff account and cannot be undone.</p>
              </div>
            </div>
            <div className="flex gap-2 mt-5">
              <button onClick={() => setDeleteId(null)} className="flex-1 py-2 text-xs font-semibold rounded-xl border border-gray-200 bg-gray-50 text-gray-600 hover:bg-gray-100 transition-colors">Cancel</button>
              <button onClick={handleDelete} className="flex-1 py-2 text-xs font-semibold rounded-xl bg-red-600 text-white hover:bg-red-700 transition-colors">Delete</button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}

export default StaffPage
