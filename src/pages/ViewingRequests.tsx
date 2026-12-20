import { useState, useEffect } from 'react'
import {
  Eye, CalendarDays, Clock, Phone, Mail, Car,
  CheckCircle, RefreshCw, XCircle, MessageCircle,
  Search, ExternalLink,
} from 'lucide-react'

type ViewingStatus = 'pending' | 'approved' | 'rescheduled' | 'cancelled'

interface ViewingRequest {
  id: number
  customerName: string
  customerEmail?: string
  customerPhone: string
  productId: number
  productName: string
  vehicleLink?: string
  preferredDate: string
  preferredTime?: string
  notes?: string
  status: ViewingStatus
  rescheduledDate?: string
  rescheduledTime?: string
  adminNote?: string
  createdAt: string
}

const STATUS: Record<ViewingStatus, { label: string; cls: string; dot: string }> = {
  pending:     { label: 'Pending',     cls: 'bg-amber-50 text-amber-700 ring-amber-200',     dot: 'bg-amber-400'   },
  approved:    { label: 'Approved',    cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200', dot: 'bg-emerald-500' },
  rescheduled: { label: 'Rescheduled', cls: 'bg-blue-50 text-blue-700 ring-blue-200',         dot: 'bg-blue-500'    },
  cancelled:   { label: 'Cancelled',   cls: 'bg-gray-100 text-gray-500 ring-gray-200',        dot: 'bg-gray-400'    },
}

const TIME_OPTIONS = ['', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00']

function fmtDate(d: string) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' })
}
function fmtTime(t?: string) {
  if (!t) return ''
  const [h, m] = t.split(':').map(Number)
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`
}
function waHref(phone: string, name: string, product: string, id: number) {
  const num = phone.replace(/\D/g, '').replace(/^0/, '254')
  return `https://wa.me/${num}?text=${encodeURIComponent(`Hi ${name}, regarding your viewing request for ${product} (Ref: VW-${id}).`)}`
}

const ViewingRequests: React.FC = () => {
  const [requests, setRequests] = useState<ViewingRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState<ViewingStatus | 'all'>('pending')
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState<{ request: ViewingRequest; action: 'approve' | 'reschedule' | 'cancel' } | null>(null)
  const [rescheduleDate, setRescheduleDate] = useState('')
  const [rescheduleTime, setRescheduleTime] = useState('')
  const [adminNote, setAdminNote] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => { load() }, [])

  const load = async () => {
    setLoading(true)
    try {
      const data = await fetch('/api/viewing-requests').then(r => r.json())
      setRequests(Array.isArray(data) ? data : [])
    } catch { /* silent */ } finally { setLoading(false) }
  }

  const openModal = (request: ViewingRequest, action: 'approve' | 'reschedule' | 'cancel') => {
    setModal({ request, action })
    setRescheduleDate('')
    setRescheduleTime('')
    setAdminNote('')
  }

  const handleUpdate = async () => {
    if (!modal) return
    setSaving(true)
    const statusMap = { approve: 'approved', reschedule: 'rescheduled', cancel: 'cancelled' } as const
    try {
      const res = await fetch(`/api/viewing-requests/${modal.request.id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: statusMap[modal.action],
          rescheduledDate: modal.action === 'reschedule' ? rescheduleDate : undefined,
          rescheduledTime: modal.action === 'reschedule' ? rescheduleTime : undefined,
          adminNote: adminNote || undefined,
        }),
      })
      const updated = await res.json()
      setRequests(prev => prev.map(r => r.id === updated.id ? updated : r))
      setModal(null)
    } catch (e) { console.error(e) } finally { setSaving(false) }
  }

  const counts = {
    all:         requests.length,
    pending:     requests.filter(r => r.status === 'pending').length,
    approved:    requests.filter(r => r.status === 'approved').length,
    rescheduled: requests.filter(r => r.status === 'rescheduled').length,
    cancelled:   requests.filter(r => r.status === 'cancelled').length,
  }

  const filtered = requests
    .filter(r => filterStatus === 'all' || r.status === filterStatus)
    .filter(r => {
      const q = search.toLowerCase()
      return !q || r.customerName.toLowerCase().includes(q) || r.productName.toLowerCase().includes(q) || r.customerPhone.includes(q)
    })

  return (
    <div className="w-full pb-20">

      {/* ── Header ── */}
      <div className="flex items-start justify-between pb-5">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Viewing Requests</h1>
          <p className="text-xs text-gray-500 mt-0.5">Manage customer vehicle viewing appointments</p>
        </div>
        <button
          onClick={load}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors shadow-sm"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {/* ── Stat strip ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        {([
          { key: 'pending',     label: 'Pending',     color: 'border-t-amber-400'   },
          { key: 'approved',    label: 'Approved',    color: 'border-t-emerald-500' },
          { key: 'rescheduled', label: 'Rescheduled', color: 'border-t-blue-500'    },
          { key: 'cancelled',   label: 'Cancelled',   color: 'border-t-gray-300'    },
        ] as const).map(({ key, label, color }) => (
          <button
            key={key}
            onClick={() => setFilterStatus(filterStatus === key ? 'all' : key)}
            className={`bg-white rounded-xl border border-gray-200 border-t-2 ${color} shadow-sm px-4 py-3 text-left transition-shadow hover:shadow-md ${filterStatus === key ? 'ring-2 ring-offset-1 ring-blue-400' : ''}`}
          >
            <p className="text-2xl font-extrabold text-gray-900">{counts[key]}</p>
            <p className="text-xs text-gray-500 mt-0.5">{label}</p>
          </button>
        ))}
      </div>

      {/* ── Search + filter bar ── */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search name, vehicle or phone…"
            className="w-full pl-8 pr-3 h-9 text-sm rounded-lg border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-400 shadow-sm"
          />
        </div>
        <div className="flex gap-1.5">
          {(['all', 'pending', 'approved', 'rescheduled', 'cancelled'] as const).map(s => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className={`px-3 h-9 rounded-lg text-xs font-medium border transition-colors capitalize ${
                filterStatus === s
                  ? 'bg-gray-900 text-white border-gray-900'
                  : 'bg-white text-gray-500 border-gray-200 hover:border-gray-300'
              }`}
            >
              {s === 'all' ? `All (${counts.all})` : `${STATUS[s].label} (${counts[s]})`}
            </button>
          ))}
        </div>
      </div>

      {/* ── Table ── */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-48 gap-3">
            <div className="animate-spin rounded-full h-7 w-7 border-2 border-blue-500 border-t-transparent" />
            <p className="text-xs text-gray-400">Loading…</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3 text-gray-400">
            <Eye className="h-8 w-8" />
            <p className="text-sm font-medium text-gray-500">No viewing requests found</p>
            <p className="text-xs">{search ? 'Try a different search term' : 'Requests will appear here once customers book viewings'}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="text-left text-[11px] font-semibold text-gray-500 uppercase tracking-wide px-4 py-3 whitespace-nowrap">Ref</th>
                  <th className="text-left text-[11px] font-semibold text-gray-500 uppercase tracking-wide px-4 py-3 whitespace-nowrap">Customer</th>
                  <th className="text-left text-[11px] font-semibold text-gray-500 uppercase tracking-wide px-4 py-3 whitespace-nowrap">Vehicle</th>
                  <th className="text-left text-[11px] font-semibold text-gray-500 uppercase tracking-wide px-4 py-3 whitespace-nowrap">Date &amp; Time</th>
                  <th className="text-left text-[11px] font-semibold text-gray-500 uppercase tracking-wide px-4 py-3 whitespace-nowrap">Status</th>
                  <th className="text-left text-[11px] font-semibold text-gray-500 uppercase tracking-wide px-4 py-3 whitespace-nowrap">Submitted</th>
                  <th className="text-right text-[11px] font-semibold text-gray-500 uppercase tracking-wide px-4 py-3 whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(r => {
                  const cfg = STATUS[r.status]
                  return (
                    <tr key={r.id} className={`hover:bg-gray-50 transition-colors ${r.status === 'pending' ? 'bg-amber-50/30' : ''}`}>

                      {/* Ref */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="font-mono text-xs text-gray-400">VW-{r.id}</span>
                      </td>

                      {/* Customer */}
                      <td className="px-4 py-3">
                        <p className="font-semibold text-gray-900 text-sm leading-tight whitespace-nowrap">{r.customerName}</p>
                        <a href={`tel:${r.customerPhone}`} className="flex items-center gap-1 text-xs text-gray-500 hover:text-blue-600 mt-0.5 whitespace-nowrap">
                          <Phone className="h-2.5 w-2.5" />{r.customerPhone}
                        </a>
                        {r.customerEmail && (
                          <a href={`mailto:${r.customerEmail}`} className="flex items-center gap-1 text-xs text-gray-400 hover:text-blue-600 truncate max-w-[160px]">
                            <Mail className="h-2.5 w-2.5 flex-none" />{r.customerEmail}
                          </a>
                        )}
                      </td>

                      {/* Vehicle */}
                      <td className="px-4 py-3 max-w-[200px]">
                        {r.vehicleLink ? (
                          <a href={r.vehicleLink} target="_blank" rel="noopener noreferrer"
                            className="flex items-center gap-1 text-sm font-medium text-blue-600 hover:underline truncate">
                            <Car className="h-3.5 w-3.5 flex-none text-gray-400" />
                            <span className="truncate">{r.productName}</span>
                            <ExternalLink className="h-3 w-3 flex-none" />
                          </a>
                        ) : (
                          <span className="flex items-center gap-1 text-sm font-medium text-gray-800 truncate">
                            <Car className="h-3.5 w-3.5 flex-none text-gray-400" />
                            <span className="truncate">{r.productName}</span>
                          </span>
                        )}
                        {r.notes && (
                          <p className="text-xs text-gray-400 italic truncate max-w-[180px] mt-0.5">"{r.notes}"</p>
                        )}
                      </td>

                      {/* Date & Time */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="flex items-center gap-1 text-xs font-semibold text-gray-800">
                          <CalendarDays className="h-3.5 w-3.5 text-blue-400 flex-none" />
                          {fmtDate(r.preferredDate)}
                        </span>
                        {r.preferredTime && (
                          <span className="flex items-center gap-1 text-xs text-gray-400 mt-0.5">
                            <Clock className="h-3 w-3" />{fmtTime(r.preferredTime)}
                          </span>
                        )}
                        {r.status === 'rescheduled' && r.rescheduledDate && (
                          <span className="flex items-center gap-1 text-xs text-blue-600 font-medium mt-1">
                            <RefreshCw className="h-3 w-3" />
                            {fmtDate(r.rescheduledDate)}
                            {r.rescheduledTime && <span className="text-blue-400">· {fmtTime(r.rescheduledTime)}</span>}
                          </span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full ring-1 ${cfg.cls}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
                          {cfg.label}
                        </span>
                        {r.adminNote && (
                          <p className="text-[11px] text-gray-400 italic mt-1 max-w-[140px] truncate" title={r.adminNote}>
                            {r.adminNote}
                          </p>
                        )}
                      </td>

                      {/* Submitted */}
                      <td className="px-4 py-3 whitespace-nowrap text-xs text-gray-400">
                        {new Date(r.createdAt).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* WhatsApp */}
                          <a
                            href={waHref(r.customerPhone, r.customerName, r.productName, r.id)}
                            target="_blank" rel="noopener noreferrer"
                            title="WhatsApp"
                            className="h-7 w-7 flex items-center justify-center rounded-lg bg-green-50 hover:bg-green-100 text-green-600 border border-green-200 transition-colors"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                          </a>

                          {r.status !== 'cancelled' && (
                            <>
                              {r.status !== 'approved' && (
                                <button
                                  onClick={() => openModal(r, 'approve')}
                                  title="Approve"
                                  className="h-7 w-7 flex items-center justify-center rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-600 border border-emerald-200 transition-colors"
                                >
                                  <CheckCircle className="h-3.5 w-3.5" />
                                </button>
                              )}
                              <button
                                onClick={() => openModal(r, 'reschedule')}
                                title="Reschedule"
                                className="h-7 w-7 flex items-center justify-center rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 border border-blue-200 transition-colors"
                              >
                                <RefreshCw className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => openModal(r, 'cancel')}
                                title="Cancel"
                                className="h-7 w-7 flex items-center justify-center rounded-lg bg-red-50 hover:bg-red-100 text-red-500 border border-red-200 transition-colors"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Row count footer */}
        {!loading && filtered.length > 0 && (
          <div className="border-t border-gray-100 px-4 py-2.5 flex items-center justify-between bg-gray-50">
            <p className="text-xs text-gray-400">
              Showing <span className="font-semibold text-gray-600">{filtered.length}</span> of <span className="font-semibold text-gray-600">{requests.length}</span> requests
            </p>
          </div>
        )}
      </div>

      {/* ── Action Modal ── */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" onClick={() => setModal(null)}>
          <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>

            {/* Coloured header */}
            <div className={`px-5 py-4 flex items-center justify-between border-b ${
              modal.action === 'approve'    ? 'bg-emerald-50 border-emerald-100' :
              modal.action === 'reschedule' ? 'bg-blue-50 border-blue-100' :
                                             'bg-red-50 border-red-100'
            }`}>
              <div className="flex items-center gap-2">
                {modal.action === 'approve'    && <CheckCircle className="h-4 w-4 text-emerald-600" />}
                {modal.action === 'reschedule' && <RefreshCw   className="h-4 w-4 text-blue-600"    />}
                {modal.action === 'cancel'     && <XCircle     className="h-4 w-4 text-red-500"      />}
                <h3 className={`text-sm font-bold ${
                  modal.action === 'approve'    ? 'text-emerald-800' :
                  modal.action === 'reschedule' ? 'text-blue-800' : 'text-red-700'
                }`}>
                  {modal.action === 'approve' ? 'Approve Viewing' : modal.action === 'reschedule' ? 'Reschedule Viewing' : 'Cancel Viewing'}
                </h3>
              </div>
              <button onClick={() => setModal(null)} className="h-7 w-7 flex items-center justify-center rounded-full hover:bg-black/5 text-gray-400 transition-colors">
                <XCircle className="h-4 w-4" />
              </button>
            </div>

            {/* Booking summary */}
            <div className="mx-5 mt-4 p-3 rounded-xl bg-gray-50 border border-gray-100 space-y-1">
              <p className="text-xs font-semibold text-gray-800 truncate">{modal.request.productName}</p>
              <p className="text-xs text-gray-500">{modal.request.customerName} · {modal.request.customerPhone}</p>
              <p className="text-xs text-gray-500 flex items-center gap-1">
                <CalendarDays className="h-3 w-3" />
                {fmtDate(modal.request.preferredDate)}
                {modal.request.preferredTime && <> · {fmtTime(modal.request.preferredTime)}</>}
              </p>
            </div>

            <div className="px-5 py-4 space-y-3">
              {modal.action === 'reschedule' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-gray-700 mb-1 block">New Date <span className="text-red-500">*</span></label>
                    <input
                      type="date"
                      min={new Date().toISOString().split('T')[0]}
                      value={rescheduleDate}
                      onChange={e => setRescheduleDate(e.target.value)}
                      className="w-full h-9 px-2.5 text-sm rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-400"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-700 mb-1 block">New Time</label>
                    <select
                      value={rescheduleTime}
                      onChange={e => setRescheduleTime(e.target.value)}
                      className="w-full h-9 px-2.5 text-sm rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-400"
                    >
                      {TIME_OPTIONS.map(t => <option key={t} value={t}>{t ? fmtTime(t) : 'Any time'}</option>)}
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label className="text-xs font-semibold text-gray-700 mb-1 block">
                  Note to customer <span className="text-gray-400 font-normal">(optional — sent in email)</span>
                </label>
                <textarea
                  value={adminNote}
                  onChange={e => setAdminNote(e.target.value)}
                  rows={2}
                  placeholder="e.g. Please bring your ID and driving licence…"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none"
                />
              </div>

              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => setModal(null)}
                  className="flex-1 h-9 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Go Back
                </button>
                <button
                  onClick={handleUpdate}
                  disabled={saving || (modal.action === 'reschedule' && !rescheduleDate)}
                  className={`flex-1 h-9 text-sm font-semibold rounded-lg transition-colors disabled:opacity-50 text-white flex items-center justify-center gap-1.5 ${
                    modal.action === 'approve'    ? 'bg-emerald-600 hover:bg-emerald-700' :
                    modal.action === 'reschedule' ? 'bg-blue-600 hover:bg-blue-700' :
                                                   'bg-red-600 hover:bg-red-700'
                  }`}
                >
                  {saving
                    ? <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    : modal.action === 'approve'    ? <><CheckCircle className="h-3.5 w-3.5" /> Confirm</>
                    : modal.action === 'reschedule' ? <><RefreshCw   className="h-3.5 w-3.5" /> Reschedule</>
                    :                                <><XCircle     className="h-3.5 w-3.5" /> Cancel Viewing</>
                  }
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ViewingRequests
