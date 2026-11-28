'use client'

import { useEffect, useState, useCallback, useMemo } from 'react'
import Link from 'next/link'
import { RefreshCw, FileText, ChevronRight, Plus } from 'lucide-react'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { Transaction, TransactionStatus } from '@/types'

type FilterTab = 'all' | 'unpaid' | 'paid'

function InvoiceStatusBadge({ status }: { status: TransactionStatus }) {
  const configs: Record<TransactionStatus, { label: string; className: string }> = {
    paid: { label: 'Lunas', className: 'bg-green-100 text-[#16A34A]' },
    pending: { label: 'Belum Lunas', className: 'bg-amber-100 text-[#D97706]' },
    partial: { label: 'Sebagian', className: 'bg-orange-100 text-orange-700' },
    cancelled: { label: 'Dibatalkan', className: 'bg-red-100 text-[#DC2626]' },
  }
  const c = configs[status] ?? { label: status, className: 'bg-gray-100 text-gray-600' }
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${c.className}`}>
      {c.label}
    </span>
  )
}

export default function InvoicesPage() {
  const [filter, setFilter] = useState<FilterTab>('all')
  const [invoices, setInvoices] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)

  const fetchInvoices = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/transactions')
      const json = await res.json()
      setInvoices(json.data ?? [])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchInvoices()
  }, [fetchInvoices])

  const filteredInvoices = useMemo(() => {
    if (filter === 'paid') return invoices.filter((inv) => inv.status === 'paid')
    if (filter === 'unpaid') return invoices.filter((inv) => inv.status === 'pending' || inv.status === 'partial')
    return invoices
  }, [invoices, filter])

  return (
    <div className="min-h-screen bg-[#FAFAF9] pb-24">
      {/* Header */}
      <div className="bg-white border-b border-[#E5E5E0] px-4 py-4 sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-[#1A1A1A]">Daftar Invoice</h1>
            <p className="text-xs text-gray-500 mt-0.5">Riwayat transaksi & tagihan piutang</p>
          </div>
          <button
            onClick={() => fetchInvoices()}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors"
            title="Refresh daftar invoice"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-1 mt-3 bg-gray-100 rounded-lg p-1">
          {([
            { key: 'all', label: 'Semua' },
            { key: 'unpaid', label: 'Belum Lunas' },
            { key: 'paid', label: 'Lunas' },
          ] as { key: FilterTab; label: string }[]).map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              className={`flex-1 py-2 px-2 rounded-md text-xs font-semibold transition-colors ${
                filter === tab.key ? 'bg-white text-[#1A1A1A] shadow-sm' : 'text-gray-500'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white rounded-xl border border-[#E5E5E0] p-4 animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-1/2 mb-2" />
                <div className="h-3 bg-gray-100 rounded w-1/3" />
              </div>
            ))}
          </div>
        ) : filteredInvoices.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#E5E5E0] p-10 text-center mt-2">
            <FileText size={40} className="mx-auto text-gray-300 mb-3" />
            <p className="font-semibold text-gray-700 text-sm">Belum ada invoice</p>
            <p className="text-xs text-gray-400 mt-1 mb-4">
              {filter === 'all'
                ? 'Mulai buat transaksi penjualan pertama Anda'
                : 'Tidak ada invoice pada kategori ini'}
            </p>
            <Link
              href="/dashboard/transactions/new"
              className="inline-flex items-center gap-1.5 bg-[#16A34A] text-white text-xs font-semibold px-4 py-2.5 rounded-lg"
            >
              <Plus size={15} />
              Transaksi Baru
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredInvoices.map((inv) => {
              const remaining = Math.max(0, inv.total_amount - inv.paid_amount)
              return (
                <div
                  key={inv.id}
                  className="bg-white rounded-xl border border-[#E5E5E0] p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-sm text-[#1A1A1A]">{inv.invoice_number}</p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {inv.customer_name || 'Pelanggan Umum'} • {formatDate(inv.created_at)}
                      </p>
                    </div>
                    <InvoiceStatusBadge status={inv.status} />
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                    <div>
                      <p className="text-xs text-gray-400">Total</p>
                      <p className="text-sm font-bold text-[#1A1A1A]">
                        {formatCurrency(inv.total_amount)}
                      </p>
                      {(inv.status === 'pending' || inv.status === 'partial') && remaining > 0 && (
                        <p className="text-[11px] text-[#D97706] font-medium">
                          Sisa: {formatCurrency(remaining)}
                        </p>
                      )}
                    </div>

                    <Link
                      href={`/dashboard/invoices/${inv.id}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-green-50 text-[#16A34A] text-xs font-semibold hover:bg-green-100 transition-colors"
                    >
                      Lihat
                      <ChevronRight size={14} />
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
