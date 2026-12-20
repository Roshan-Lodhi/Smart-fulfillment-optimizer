import React, { useState, useCallback } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import {
  Upload, FileText, Table, AlertTriangle, CheckCircle,
  Download, Search, Filter, RefreshCw, MapPin, Package,
  Eye, Trash2, ChevronLeft, ChevronRight
} from 'lucide-react'
import { orderApi, warehouseApi } from '../../api'
import clsx from 'clsx'


// A simple re-implementation since react-dropzone adds too much — we'll use native file input
const OrderUpload: React.FC = () => {
  const queryClient = useQueryClient()
  const [warehouseId, setWarehouseId] = useState('demo-wh')
  const [uploadResult, setUploadResult] = useState<any>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [page, setPage] = useState(0)
  const pageSize = 20

  const { data: warehouses = [] } = useQuery({
    queryKey: ['warehouses-active'],
    queryFn: warehouseApi.getActive,
  })

  const { data: orders = [], isLoading, refetch } = useQuery({
    queryKey: ['orders'],
    queryFn: orderApi.getAll,
    refetchInterval: 15000,
  })

  const csvMutation = useMutation({
    mutationFn: ({ file, wid }: { file: File; wid: string }) => orderApi.uploadCsv(file, wid),
    onSuccess: (data) => {
      setUploadResult(data)
      queryClient.invalidateQueries({ queryKey: ['orders'] })
    },
  })

  const excelMutation = useMutation({
    mutationFn: ({ file, wid }: { file: File; wid: string }) => orderApi.uploadExcel(file, wid),
    onSuccess: (data) => {
      setUploadResult(data)
      queryClient.invalidateQueries({ queryKey: ['orders'] })
    },
  })

  const retryMutation = useMutation({
    mutationFn: orderApi.retryGeocode,
    onSuccess: () => setTimeout(() => refetch(), 2000),
  })

  const deleteMutation = useMutation({
    mutationFn: orderApi.delete,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['orders'] }),
  })

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, type: 'csv' | 'excel') => {
    const file = e.target.files?.[0]
    if (!file) return
    if (type === 'csv') csvMutation.mutate({ file, wid: warehouseId })
    else excelMutation.mutate({ file, wid: warehouseId })
    e.target.value = ''
  }

  const filteredOrders = orders.filter((o: any) => {
    const matchSearch = !searchTerm || o.customerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.orderNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.deliveryAddress?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchStatus = statusFilter === 'ALL' || o.status === statusFilter
    return matchSearch && matchStatus
  })

  const paginatedOrders = filteredOrders.slice(page * pageSize, (page + 1) * pageSize)
  const totalPages = Math.ceil(filteredOrders.length / pageSize)

  const geocodedCount = orders.filter((o: any) => o.geocoded).length
  const pendingCount = orders.filter((o: any) => o.geocodingStatus === 'PENDING').length
  const failedCount = orders.filter((o: any) => o.geocodingStatus === 'FAILED').length

  const isUploading = csvMutation.isPending || excelMutation.isPending

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-100">Order Management</h1>
          <p className="text-sm text-dark-400 mt-0.5">Upload, geocode, and manage delivery orders</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => refetch()} className="btn-secondary py-1.5">
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
          <button
            onClick={() => retryMutation.mutate()}
            disabled={retryMutation.isPending || failedCount === 0}
            className="btn-secondary py-1.5"
          >
            <MapPin className="w-4 h-4" />
            {retryMutation.isPending ? 'Retrying...' : `Retry Geocode (${failedCount})`}
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total Orders', value: orders.length, color: 'text-blue-400' },
          { label: 'Geocoded', value: geocodedCount, color: 'text-emerald-400' },
          { label: 'Pending Geocode', value: pendingCount, color: 'text-amber-400' },
          { label: 'Failed', value: failedCount, color: 'text-red-400' },
        ].map(stat => (
          <div key={stat.label} className="glass-card p-4">
            <p className={clsx('text-2xl font-bold', stat.color)}>{stat.value}</p>
            <p className="text-xs text-dark-400 mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Upload section */}
      <div className="glass-card p-5">
        <h2 className="text-sm font-semibold text-slate-200 mb-4 flex items-center gap-2">
          <Upload className="w-4 h-4 text-primary-400" /> Upload Orders
        </h2>
        <div className="flex items-end gap-3 flex-wrap">
          <div className="flex-1 min-w-[200px]">
            <label className="text-xs text-dark-400 mb-1.5 block">Target Warehouse</label>
            <select
              value={warehouseId}
              onChange={e => setWarehouseId(e.target.value)}
              className="input-field"
            >
              <option value="demo-wh">Demo Warehouse</option>
              {warehouses.map((w: any) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs text-dark-400 mb-1.5 block">CSV Upload</label>
            <label className={clsx(
              'btn-primary cursor-pointer',
              isUploading && 'opacity-50 pointer-events-none'
            )}>
              <FileText className="w-4 h-4" />
              {csvMutation.isPending ? 'Uploading...' : 'Upload CSV'}
              <input type="file" accept=".csv" onChange={e => handleFileChange(e, 'csv')} className="hidden" />
            </label>
          </div>

          <div>
            <label className="text-xs text-dark-400 mb-1.5 block">Excel Upload</label>
            <label className={clsx(
              'btn-secondary cursor-pointer',
              isUploading && 'opacity-50 pointer-events-none'
            )}>
              <Table className="w-4 h-4" />
              {excelMutation.isPending ? 'Uploading...' : 'Upload Excel'}
              <input type="file" accept=".xlsx,.xls" onChange={e => handleFileChange(e, 'excel')} className="hidden" />
            </label>
          </div>
        </div>

        {/* CSV template hint */}
        <p className="text-[10px] text-dark-500 mt-3">
          CSV columns: orderNumber, customerName, phone, email, address, city, state, pincode, weightKg, volumeCbm, valueCurrency, priority, isCod, codAmount, penaltyPerHour, maxPenalty
        </p>

        {/* Upload result */}
        {uploadResult && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className={clsx(
              'mt-3 p-3 rounded-xl border flex items-start gap-2',
              uploadResult.success
                ? 'bg-emerald-500/10 border-emerald-500/30'
                : 'bg-red-500/10 border-red-500/30'
            )}
          >
            {uploadResult.success
              ? <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              : <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
            }
            <div>
              <p className={clsx('text-xs font-semibold', uploadResult.success ? 'text-emerald-400' : 'text-red-400')}>
                {uploadResult.message}
              </p>
              {uploadResult.success && (
                <p className="text-[10px] text-dark-500 mt-0.5">Geocoding running in background...</p>
              )}
            </div>
          </motion.div>
        )}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2 px-3.5 py-2 bg-dark-800/80 border border-dark-700 rounded-xl flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-dark-500" />
          <input
            type="text"
            placeholder="Search orders..."
            value={searchTerm}
            onChange={e => { setSearchTerm(e.target.value); setPage(0) }}
            className="bg-transparent text-sm text-slate-300 placeholder-dark-500 outline-none w-full"
          />
        </div>
        <select
          value={statusFilter}
          onChange={e => { setStatusFilter(e.target.value); setPage(0) }}
          className="input-field w-40"
        >
          {['ALL', 'PENDING', 'ASSIGNED', 'IN_TRANSIT', 'DELIVERED', 'REJECTED', 'CANCELLED'].map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <span className="text-xs text-dark-500">{filteredOrders.length} orders</span>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-dark-700/50 text-dark-400 text-[10px] uppercase tracking-wider">
                <th className="px-4 py-3 text-left">Order #</th>
                <th className="px-4 py-3 text-left">Customer</th>
                <th className="px-4 py-3 text-left">Address</th>
                <th className="px-4 py-3 text-right">Weight</th>
                <th className="px-4 py-3 text-right">Value</th>
                <th className="px-4 py-3 text-center">Priority</th>
                <th className="px-4 py-3 text-center">Geocode</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dark-700/30">
              {isLoading ? (
                [...Array(5)].map((_, i) => (
                  <tr key={i}>
                    {[...Array(9)].map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="skeleton h-4 rounded" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : paginatedOrders.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-dark-500">
                    <Package className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    <p>No orders found. Upload a CSV or Excel file to get started.</p>
                  </td>
                </tr>
              ) : (
                paginatedOrders.map((order: any) => (
                  <tr key={order.id} className="hover:bg-dark-700/20 transition-colors">
                    <td className="px-4 py-3 font-mono text-primary-400 font-medium">
                      {order.orderNumber?.slice(-8)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-slate-200 font-medium">{order.customerName}</p>
                      <p className="text-dark-500">{order.customerPhone}</p>
                    </td>
                    <td className="px-4 py-3 max-w-[180px]">
                      <p className="text-slate-400 truncate">{order.deliveryAddress}</p>
                      <p className="text-dark-500">{order.city}, {order.state}</p>
                    </td>
                    <td className="px-4 py-3 text-right text-slate-300">{order.weightKg?.toFixed(1)}kg</td>
                    <td className="px-4 py-3 text-right text-emerald-400 font-medium">
                      ₹{order.valueCurrency?.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={clsx('badge text-[10px]',
                        order.priority === 'URGENT' ? 'badge-danger' :
                        order.priority === 'HIGH' ? 'badge-warning' :
                        order.priority === 'MEDIUM' ? 'badge-info' : 'badge-gray'
                      )}>
                        {order.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={clsx('badge text-[10px]',
                        order.geocodingStatus === 'SUCCESS' ? 'badge-success' :
                        order.geocodingStatus === 'FAILED' ? 'badge-danger' :
                        order.geocodingStatus === 'MANUAL' ? 'badge-purple' : 'badge-gray'
                      )}>
                        {order.geocodingStatus || 'PENDING'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={clsx('badge text-[10px]',
                        order.status === 'DELIVERED' ? 'badge-success' :
                        order.status === 'IN_TRANSIT' ? 'badge-info' :
                        order.status === 'PENDING' ? 'badge-warning' :
                        order.status === 'REJECTED' ? 'badge-danger' : 'badge-gray'
                      )}>
                        {order.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => deleteMutation.mutate(order.id)}
                        className="p-1.5 text-dark-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-dark-700/50 flex items-center justify-between">
            <p className="text-xs text-dark-500">
              Page {page + 1} of {totalPages} ({filteredOrders.length} orders)
            </p>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage(p => Math.max(0, p - 1))}
                disabled={page === 0}
                className="p-1.5 rounded-lg hover:bg-dark-700 disabled:opacity-30 text-dark-400 hover:text-slate-200 transition-all"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1}
                className="p-1.5 rounded-lg hover:bg-dark-700 disabled:opacity-30 text-dark-400 hover:text-slate-200 transition-all"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default OrderUpload
