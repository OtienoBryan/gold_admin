import { useState, useEffect } from 'react'
import { adminApiService, Enquiry } from '../services/api'
import { MessageSquare, CheckCircle, PhoneCall, XCircle, AlertCircle } from 'lucide-react'
import Pagination from '../components/ui/Pagination'

type PendingAction = { id: number; status: string; label: string; customerName: string } | null

const statusConfig = {
  new:       { label: 'New',       color: 'bg-yellow-100 text-yellow-800 border-yellow-300', ring: 'ring-yellow-500 bg-yellow-50',  icon: MessageSquare, iconColor: 'text-yellow-600', iconBg: 'bg-yellow-100' },
  contacted: { label: 'Contacted', color: 'bg-blue-100 text-blue-800 border-blue-300',       ring: 'ring-blue-500 bg-blue-50',      icon: PhoneCall,      iconColor: 'text-blue-600',   iconBg: 'bg-blue-100'   },
  closed:    { label: 'Closed',    color: 'bg-green-100 text-green-800 border-green-300',    ring: 'ring-green-500 bg-green-50',    icon: CheckCircle,    iconColor: 'text-green-600',  iconBg: 'bg-green-100'  },
}

const Dashboard: React.FC = () => {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([])
  const [loading, setLoading]     = useState(true)
  const [selectedStatus, setSelectedStatus] = useState<'new' | 'contacted' | 'closed'>('new')
  const [currentPage, setCurrentPage]   = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)
  const [updatingId, setUpdatingId]     = useState<number | null>(null)
  const [pending, setPending]           = useState<PendingAction>(null)

  useEffect(() => { load() }, [])

  const load = async () => {
    try {
      setLoading(true)
      const data = await adminApiService.getEnquiries()
      setEnquiries(data)
    } catch (e) {
      console.error('Error loading enquiries:', e)
    } finally {
      setLoading(false)
    }
  }

  const confirmAction = (id: number, status: string, label: string, customerName: string) => {
    setPending({ id, status, label, customerName })
  }

  const handleStatusChange = async () => {
    if (!pending) return
    setUpdatingId(pending.id)
    setPending(null)
    try {
      await adminApiService.updateEnquiryStatus(pending.id, pending.status)
      setEnquiries(prev => prev.map(e => e.id === pending.id ? { ...e, status: pending.status as Enquiry['status'] } : e))
    } catch (e) {
      console.error('Error updating enquiry:', e)
    } finally {
      setUpdatingId(null)
    }
  }

  const counts = {
    new:       enquiries.filter(e => e.status === 'new').length,
    contacted: enquiries.filter(e => e.status === 'contacted').length,
    closed:    enquiries.filter(e => e.status === 'closed').length,
  }

  const filtered    = enquiries.filter(e => e.status === selectedStatus)
  const totalPages  = Math.ceil(filtered.length / itemsPerPage)
  const paginated   = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)

  useEffect(() => { setCurrentPage(1) }, [selectedStatus])

  const formatPrice = (n: number) => new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES', maximumFractionDigits: 0 }).format(n)

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500" />
    </div>
  )

  return (
    <div className="space-y-6 w-full max-w-none">

      {/* Status filter cards */}
      <div className="flex flex-wrap gap-2">
        {(Object.keys(statusConfig) as Array<keyof typeof statusConfig>).map(key => {
          const cfg = statusConfig[key]
          const Icon = cfg.icon
          const isActive = selectedStatus === key
          return (
            <button
              key={key}
              onClick={() => setSelectedStatus(key)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl border transition-all duration-150 cursor-pointer select-none ${
                isActive
                  ? `${cfg.iconBg} border-transparent shadow-sm`
                  : 'bg-white border-gray-200 hover:border-gray-300 hover:bg-gray-50'
              }`}
            >
              <div className={`p-1 rounded-lg ${isActive ? 'bg-white/70' : cfg.iconBg}`}>
                <Icon className={`h-3.5 w-3.5 ${cfg.iconColor}`} />
              </div>
              <span className={`text-xs font-semibold ${isActive ? cfg.iconColor : 'text-gray-600'}`}>{cfg.label}</span>
              <span className={`text-xs font-bold px-1.5 py-0.5 rounded-md ${isActive ? 'bg-white/60 ' + cfg.iconColor : 'bg-gray-100 text-gray-500'}`}>
                {counts[key]}
              </span>
            </button>
          )
        })}
      </div>

      {/* Enquiries table */}
      <div className="table-container w-full">
        <div className="table-header flex justify-between items-center">
          <div>
            <h3 className="text-sm font-semibold text-gray-900">{statusConfig[selectedStatus].label} Enquiries</h3>
            <p className="text-xs text-gray-500 mt-0.5">{counts[selectedStatus]} enquiri{counts[selectedStatus] === 1 ? 'y' : 'es'}</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          {paginated.length > 0 ? (
            <table className="w-full border-separate border-spacing-y-1.5">
              <thead>
                <tr>
                  <th className="px-4 pb-2 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Customer</th>
                  <th className="px-4 pb-2 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Contact</th>
                  <th className="px-4 pb-2 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Vehicle</th>
                  <th className="px-4 pb-2 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Price</th>
                  <th className="px-4 pb-2 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Status</th>
                  <th className="px-4 pb-2 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Date</th>
                  <th className="px-4 pb-2 text-left text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginated.map(enq => {
                  const initials = enq.customerName.split(' ').map((w: string) => w[0]).slice(0, 2).join('').toUpperCase()
                  const cfg = statusConfig[enq.status]
                  return (
                    <tr key={enq.id} className="group">
                      {/* Customer */}
                      <td className="bg-white group-hover:bg-gray-50 transition-colors px-4 py-3 rounded-l-xl shadow-sm border border-gray-100 border-r-0">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${cfg.iconBg} ${cfg.iconColor}`}>
                            {initials}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-900 leading-tight">{enq.customerName}</p>
                            <p className="text-[10px] text-gray-400">#{enq.id}</p>
                          </div>
                        </div>
                      </td>
                      {/* Contact */}
                      <td className="bg-white group-hover:bg-gray-50 transition-colors px-4 py-3 border-y border-gray-100">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5">
                            <PhoneCall className="h-3 w-3 text-gray-400 flex-shrink-0" />
                            <span className="text-xs text-gray-800 font-medium">{enq.customerPhone}</span>
                          </div>
                          {enq.customerEmail && (
                            <div className="flex items-center gap-1.5">
                              <svg className="h-3 w-3 text-gray-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                              <span className="text-xs text-gray-500 truncate max-w-[160px]">{enq.customerEmail}</span>
                            </div>
                          )}
                        </div>
                      </td>
                      {/* Vehicle */}
                      <td className="bg-white group-hover:bg-gray-50 transition-colors px-4 py-3 border-y border-gray-100">
                        <p className="text-xs font-semibold text-gray-900 max-w-[180px] leading-tight">{enq.productName}</p>
                        {enq.vehicleLink && (
                          <a href={enq.vehicleLink} target="_blank" rel="noreferrer" className="text-[10px] text-blue-500 hover:text-blue-700 hover:underline inline-flex items-center gap-0.5 mt-0.5">
                            View listing ↗
                          </a>
                        )}
                      </td>
                      {/* Price */}
                      <td className="bg-white group-hover:bg-gray-50 transition-colors px-4 py-3 border-y border-gray-100">
                        <p className="text-sm font-bold text-gray-900 whitespace-nowrap">{formatPrice(enq.productPrice)}</p>
                      </td>
                      {/* Status */}
                      <td className="bg-white group-hover:bg-gray-50 transition-colors px-4 py-3 border-y border-gray-100">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold border ${cfg.color}`}>
                          <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" />
                          {cfg.label}
                        </span>
                      </td>
                      {/* Date */}
                      <td className="bg-white group-hover:bg-gray-50 transition-colors px-4 py-3 border-y border-gray-100">
                        <p className="text-xs font-medium text-gray-700">{new Date(enq.createdAt).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                        <p className="text-[10px] text-gray-400">{new Date(enq.createdAt).toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' })}</p>
                      </td>
                      {/* Actions */}
                      <td className="bg-white group-hover:bg-gray-50 transition-colors px-4 py-3 rounded-r-xl shadow-sm border border-gray-100 border-l-0">
                        <div className="flex gap-1.5 flex-wrap">
                          {enq.status !== 'contacted' && (
                            <button
                              disabled={updatingId === enq.id}
                              onClick={() => confirmAction(enq.id, 'contacted', 'Mark as Contacted', enq.customerName)}
                              className="inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 hover:border-blue-300 transition-all disabled:opacity-50"
                            >
                              <PhoneCall className="h-3 w-3" /> Contacted
                            </button>
                          )}
                          {enq.status !== 'closed' && (
                            <button
                              disabled={updatingId === enq.id}
                              onClick={() => confirmAction(enq.id, 'closed', 'Close Enquiry', enq.customerName)}
                              className="inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-1.5 rounded-lg bg-green-50 text-green-700 border border-green-200 hover:bg-green-100 hover:border-green-300 transition-all disabled:opacity-50"
                            >
                              <CheckCircle className="h-3 w-3" /> Close
                            </button>
                          )}
                          {enq.status !== 'new' && (
                            <button
                              disabled={updatingId === enq.id}
                              onClick={() => confirmAction(enq.id, 'new', 'Reopen Enquiry', enq.customerName)}
                              className="inline-flex items-center gap-1 text-[10px] font-semibold px-2.5 py-1.5 rounded-lg bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100 hover:border-gray-300 transition-all disabled:opacity-50"
                            >
                              <XCircle className="h-3 w-3" /> Reopen
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-gray-400">
              <MessageSquare className="h-10 w-10 mb-3 opacity-30" />
              <p className="text-sm font-medium">No {statusConfig[selectedStatus].label.toLowerCase()} enquiries</p>
              <p className="text-xs mt-1 opacity-70">They'll appear here when customers submit enquiries.</p>
            </div>
          )}
        </div>

        {filtered.length > itemsPerPage && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={filtered.length}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
            onItemsPerPageChange={(n) => { setItemsPerPage(n); setCurrentPage(1) }}
          />
        )}
      </div>

      {/* Confirmation modal */}
      {pending && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setPending(null)}>
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
          <div
            className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 animate-[fadeInUp_0.15s_ease-out]"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-start gap-4">
              <div className="p-2.5 bg-amber-50 rounded-xl flex-shrink-0">
                <AlertCircle className="h-5 w-5 text-amber-500" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-bold text-gray-900">{pending.label}</h3>
                <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                  Are you sure you want to <span className="font-semibold text-gray-700">{pending.label.toLowerCase()}</span> for{' '}
                  <span className="font-semibold text-gray-700">{pending.customerName}</span>? This will update the enquiry status immediately.
                </p>
              </div>
            </div>

            <div className="flex gap-2 mt-5">
              <button
                onClick={() => setPending(null)}
                className="flex-1 py-2 text-xs font-semibold rounded-xl border border-gray-200 bg-gray-50 text-gray-600 hover:bg-gray-100 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleStatusChange}
                className="flex-1 py-2 text-xs font-semibold rounded-xl bg-gray-900 text-white hover:bg-gray-700 transition-colors"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}

export default Dashboard
