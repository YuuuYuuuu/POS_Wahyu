'use client'

import { useEffect, useState, useCallback } from 'react'
import Link from 'next/link'
import { Plus, RefreshCw, Package, AlertTriangle, ChevronLeft, ChevronRight } from 'lucide-react'
import { formatCurrency, formatDate, getDaysUntilExpired, getExpiredAlertLevel } from '@/lib/utils'
import type { StockBatch } from '@/types'

type TabType = 'batches' | 'alerts'
type FilterType = 'all' | 'expiring' | 'expired'

function ExpiredBadge({ expiredDate }: { expiredDate: string | null | undefined }) {
  if (!expiredDate) return null
  const days = getDaysUntilExpired(expiredDate)
  const level = getExpiredAlertLevel(days)
  if (level === 'safe') return null

  const configs = {
    expired: { label: 'Sudah Expired', className: 'bg-red-100 text-red-700 border border-red-200' },
    critical: { label: `${days}h lagi`, className: 'bg-red-100 text-red-700 border border-red-200' },
    warning: { label: `${days}h lagi`, className: 'bg-amber-100 text-amber-700 border border-amber-200' },
    soon: { label: `${days}h lagi`, className: 'bg-orange-100 text-orange-700 border border-orange-200' },
    safe: { label: '', className: '' },
  }

  const config = configs[level]
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${config.className}`}>
      {config.label}
    </span>
  )
}

function BatchStatusBadge({ status }: { status: string }) {
  const configs: Record<string, { label: string; className: string }> = {
    active: { label: 'Aktif', className: 'bg-green-100 text-green-700' },
    expired: { label: 'Expired', className: 'bg-red-100 text-red-700' },
    depleted: { label: 'Habis', className: 'bg-gray-100 text-gray-600' },
  }
  const c = configs[status] ?? { label: status, className: 'bg-gray-100 text-gray-600' }
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${c.className}`}>
      {c.label}
    </span>
  )
}

interface AlertBatch extends Omit<StockBatch, 'product'> {
  product?: { id: string; name: string; unit: string; image_url: string | null }
}

export default function StockPage() {
  const [activeTab, setActiveTab] = useState<TabType>('batches')
  const [filter, setFilter] = useState<FilterType>('all')
  const [batches, setBatches] = useState<StockBatch[]>([])
  const [alertBatches, setAlertBatches] = useState<AlertBatch[]>([])
  const [loading, setLoading] = useState(false)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const LIMIT = 20

  const fetchBatches = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page) })
      if (filter === 'expiring') {
        const d = new Date()
        d.setDate(d.getDate() + 14)
        params.set('expired_before', d.toISOString().split('T')[0])
        params.set('status', 'active')
      } else if (filter === 'expired') {
        params.set('status', 'expired')
      }
      const res = await fetch(`/api/stock?${params.toString()}`)
      const json = await res.json()
      setBatches(json.data ?? [])
      setTotal(json.total ?? 0)
    } finally {
      setLoading(false)
    }
  }, [page, filter])

  const fetchAlerts = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/stock/alerts')
      const json = await res.json()
      const all = [...(json.critical ?? []), ...(json.warning ?? []), ...(json.soon ?? [])]
      all.sort((a, b) => {
        const da = getDaysUntilExpired(a.expired_date) ?? 999
        const db = getDaysUntilExpired(b.expired_date) ?? 999
        return da - db
      })
      setAlertBatches(all)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (activeTab === 'batches') fetchBatches()
    else fetchAlerts()
  }, [activeTab, fetchBatches, fetchAlerts])

  const totalPages = Math.ceil(total / LIMIT)

  return (
    <div className="min-h-screen bg-[#FAFAF9] pb-24">
      {/* Header */}
      <div className="bg-white border-b border-[#E5E5E0] px-4 py-4 sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-[#1A1A1A]">Stok & Barang Masuk</h1>
            <p className="text-xs text-gray-500 mt-0.5">Kelola stok produk Anda</p>
          </div>
          <button
            onClick={() => activeTab === 'batches' ? fetchBatches() : fetchAlerts()}
            className="p-2 rounded-lg text-gray-500 hover:bg-gray-100"
          >
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mt-3 bg-gray-100 rounded-lg p-1">
          <button
            onClick={() => { setActiveTab('batches'); setPage(1) }}
            className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors ${
              activeTab === 'batches' ? 'bg-white text-[#1A1A1A] shadow-sm' : 'text-gray-500'
            }`}
          >
            <span className="flex items-center justify-center gap-1.5">
              <Package size={15} />
              Barang Masuk
            </span>
          </button>
          <button
            onClick={() => setActiveTab('alerts')}
            className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-colors ${
              activeTab === 'alerts' ? 'bg-white text-[#1A1A1A] shadow-sm' : 'text-gray-500'
            }`}
          >
            <span className="flex items-center justify-center gap-1.5">
              <AlertTriangle size={15} />
              Alert Expired
            </span>
          </button>
        </div>
      </div>

      {/* Barang Masuk Tab */}
      {activeTab === 'batches' && (
        <div className="p-4">
          {/* Filter */}
          <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
            {(['all', 'expiring', 'expired'] as FilterType[]).map((f) => (
              <button
                key={f}
                onClick={() => { setFilter(f); setPage(1) }}
                className={`flex-shrink-0 px-3 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                  filter === f
                    ? 'bg-[#16A34A] text-white border-[#16A34A]'
                    : 'bg-white text-gray-600 border-[#E5E5E0]'
                }`}
              >
                {f === 'all' ? 'Semua' : f === 'expiring' ? 'Akan Expired' : 'Sudah Expired'}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white rounded-xl border border-[#E5E5E0] p-4 animate-pulse">
                  <div className="h-4 bg-gray-200 rounded w-1/2 mb-2" />
                  <div className="h-3 bg-gray-100 rounded w-3/4" />
                </div>
              ))}
            </div>
          ) : batches.length === 0 ? (
            <div className="text-center py-16">
              <Package size={40} className="mx-auto text-gray-300 mb-3" />
              <p className="text-gray-500 font-medium">Belum ada data barang masuk</p>
              <p className="text-sm text-gray-400 mt-1">Tap tombol + untuk menambah barang</p>
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {batches.map((batch) => {
                  const batchWithProduct = batch as StockBatch & { product?: { name: string; unit: string } }
                  return (
                    <div key={batch.id} className="bg-white rounded-xl border border-[#E5E5E0] p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-[#1A1A1A] text-sm truncate">
                            {batchWithProduct.product?.name ?? 'Produk tidak diketahui'}
                          </p>
                          <p className="text-xs text-gray-500 mt-0.5">
                            Diterima: {formatDate(batch.received_date)}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <BatchStatusBadge status={batch.status} />
                          <ExpiredBadge expiredDate={batch.expired_date as string | null} />
                        </div>
                      </div>
                      <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                        <div className="bg-gray-50 rounded-lg p-2">
                          <p className="text-gray-400">Masuk</p>
                          <p className="font-semibold text-[#1A1A1A]">{batch.quantity} {batchWithProduct.product?.unit}</p>
                        </div>
                        <div className="bg-gray-50 rounded-lg p-2">
                          <p className="text-gray-400">Sisa</p>
                          <p className="font-semibold text-[#1A1A1A]">{batch.remaining_qty} {batchWithProduct.product?.unit}</p>
                        </div>
                        <div className="bg-gray-50 rounded-lg p-2">
                          <p className="text-gray-400">Harga Beli</p>
                          <p className="font-semibold text-[#1A1A1A]">{formatCurrency(batch.buy_price)}</p>
                        </div>
                      </div>
                      {batch.expired_date && (
                        <div className="mt-2 text-xs text-gray-500 flex items-center gap-1">
                          <span>Expired:</span>
                          <span className="font-medium">{formatDate(batch.expired_date as string)}</span>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-3 mt-6">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="p-2 rounded-lg border border-[#E5E5E0] disabled:opacity-40"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span className="text-sm text-gray-600">
                    {page} / {totalPages}
                  </span>
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="p-2 rounded-lg border border-[#E5E5E0] disabled:opacity-40"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Alert Expired Tab */}
      {activeTab === 'alerts' && (
        <div className="p-4">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white rounded-xl border border-[#E5E5E0] p-4 animate-pulse">
                  <div className="h-4 bg-gray-200 rounded w-1/2 mb-2" />
                  <div className="h-3 bg-gray-100 rounded w-3/4" />
                </div>
              ))}
            </div>
          ) : alertBatches.length === 0 ? (
            <div className="text-center py-16">
              <AlertTriangle size={40} className="mx-auto text-gray-300 mb-3" />
              <p className="text-gray-500 font-medium">Tidak ada produk yang akan expired</p>
              <p className="text-sm text-gray-400 mt-1">Semua stok masih aman</p>
            </div>
          ) : (
            <div className="space-y-3">
              {alertBatches.map((batch) => {
                const days = getDaysUntilExpired(batch.expired_date as string | null)
                const level = getExpiredAlertLevel(days)
                const colorMap: Record<string, string> = {
                  expired: 'border-l-red-500 bg-red-50',
                  critical: 'border-l-red-500 bg-red-50',
                  warning: 'border-l-amber-500 bg-amber-50',
                  soon: 'border-l-orange-500 bg-orange-50',
                  safe: 'border-l-gray-300 bg-white',
                }
                return (
                  <div
                    key={batch.id}
                    className={`bg-white rounded-xl border border-[#E5E5E0] border-l-4 ${colorMap[level]} p-4`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-sm text-[#1A1A1A]">
                          {(batch as AlertBatch).product?.name ?? 'Produk'}
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          Expired: {formatDate(batch.expired_date as string)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-400">Sisa</p>
                        <p className="font-bold text-sm">{batch.remaining_qty} {(batch as AlertBatch).product?.unit}</p>
                      </div>
                    </div>
                    <div className="mt-2">
                      <ExpiredBadge expiredDate={batch.expired_date as string | null} />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* FAB */}
      <Link
        href="/dashboard/stock/new"
        className="fixed bottom-6 right-4 flex items-center gap-2 bg-[#16A34A] text-white px-4 py-3.5 rounded-full shadow-lg shadow-green-200 hover:bg-green-700 transition-colors font-medium text-sm"
      >
        <Plus size={18} />
        Barang Masuk
      </Link>
    </div>
  )
}
