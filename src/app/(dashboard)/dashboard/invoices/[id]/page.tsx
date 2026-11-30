'use client'

import { useEffect, useState, useCallback } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import {
  ArrowLeft,
  Share2,
  CreditCard,
  XCircle,
  CheckCircle2,
  Clock,
  Receipt,
  X,
} from 'lucide-react'
import { formatCurrency, formatDate } from '@/lib/utils'
import { toast } from '@/hooks/use-toast'
import type { Transaction, PaymentMethod, TransactionStatus } from '@/types'

function StatusBadge({ status }: { status: TransactionStatus }) {
  const configs: Record<TransactionStatus, { label: string; className: string }> = {
    paid: { label: 'Lunas', className: 'bg-green-100 text-[#16A34A]' },
    pending: { label: 'Belum Lunas', className: 'bg-amber-100 text-[#D97706]' },
    partial: { label: 'Dibayar Sebagian', className: 'bg-orange-100 text-orange-700' },
    cancelled: { label: 'Dibatalkan', className: 'bg-red-100 text-[#DC2626]' },
  }
  const c = configs[status] ?? { label: status, className: 'bg-gray-100 text-gray-600' }
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${c.className}`}>
      {c.label}
    </span>
  )
}

export default function InvoiceDetailPage() {
  const params = useParams<{ id: string }>()
  const invoiceId = params?.id

  const [invoice, setInvoice] = useState<Transaction | null>(null)
  const [loading, setLoading] = useState(true)

  // Payment bottom sheet
  const [paymentSheetOpen, setPaymentSheetOpen] = useState(false)
  const [payAmount, setPayAmount] = useState('')
  const [payMethod, setPayMethod] = useState<PaymentMethod>('cash')
  const [payNotes, setPayNotes] = useState('')
  const [submittingPay, setSubmittingPay] = useState(false)

  // Cancel confirmation dialog
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false)
  const [cancelling, setCancelling] = useState(false)

  const fetchDetail = useCallback(async () => {
    if (!invoiceId) return
    setLoading(true)
    try {
      const res = await fetch(`/api/transactions/${invoiceId}`)
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'Invoice tidak ditemukan')
      setInvoice(json.data)
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: err instanceof Error ? err.message : 'Gagal memuat invoice',
      })
    } finally {
      setLoading(false)
    }
  }, [invoiceId])

  useEffect(() => {
    fetchDetail()
  }, [fetchDetail])

  const remainingAmount = invoice
    ? Math.max(0, invoice.total_amount - invoice.paid_amount)
    : 0

  const openPaymentSheet = () => {
    setPayAmount(String(remainingAmount))
    setPayMethod('cash')
    setPayNotes('')
    setPaymentSheetOpen(true)
  }

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!invoice) return
    const amountNum = Number(payAmount)
    if (!amountNum || amountNum <= 0) {
      toast({ variant: 'destructive', title: 'Validasi', description: 'Jumlah pembayaran harus lebih dari 0' })
      return
    }

    setSubmittingPay(true)
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transaction_id: invoice.id,
          amount: amountNum,
          payment_method: payMethod,
          notes: payNotes.trim() || null,
        }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'Gagal mencatat pembayaran')

      toast({ variant: 'success', title: 'Berhasil', description: 'Pembayaran berhasil dicatat' })
      setPaymentSheetOpen(false)
      fetchDetail()
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Gagal',
        description: err instanceof Error ? err.message : 'Terjadi kesalahan',
      })
    } finally {
      setSubmittingPay(false)
    }
  }

  const handleCancelInvoice = async () => {
    if (!invoice) return
    setCancelling(true)
    try {
      const res = await fetch(`/api/transactions/${invoice.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'cancelled' }),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'Gagal membatalkan invoice')

      toast({ variant: 'success', title: 'Dibatalkan', description: 'Invoice telah dibatalkan' })
      setCancelDialogOpen(false)
      fetchDetail()
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Gagal',
        description: err instanceof Error ? err.message : 'Terjadi kesalahan',
      })
    } finally {
      setCancelling(false)
    }
  }

  const handleShare = async () => {
    if (!invoice) return
    const url = `${window.location.origin}/invoice/${invoice.id}`
    const summaryText = `Invoice ${invoice.invoice_number}\nTotal: ${formatCurrency(invoice.total_amount)}\nStatus: ${invoice.status === 'paid' ? 'Lunas' : 'Belum Lunas'}`

    if (navigator.share) {
      try {
        await navigator.share({
          title: `Invoice ${invoice.invoice_number}`,
          text: summaryText,
          url,
        })
        return
      } catch {
        // Fallback to clipboard if cancelled/unsupported
      }
    }

    try {
      await navigator.clipboard.writeText(url)
      toast({ variant: 'success', title: 'Disalin', description: 'Link invoice disalin ke clipboard' })
    } catch {
      toast({ variant: 'destructive', title: 'Gagal', description: 'Tidak dapat menyalin link' })
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAF9] p-4 space-y-4">
        <div className="h-12 bg-white rounded-xl animate-pulse" />
        <div className="h-40 bg-white rounded-xl animate-pulse" />
        <div className="h-32 bg-white rounded-xl animate-pulse" />
      </div>
    )
  }

  if (!invoice) {
    return (
      <div className="min-h-screen bg-[#FAFAF9] p-4 flex flex-col items-center justify-center text-center">
        <Receipt size={44} className="text-gray-300 mb-3" />
        <p className="font-semibold text-gray-700">Invoice tidak ditemukan</p>
        <Link href="/dashboard/invoices" className="mt-4 text-sm text-[#16A34A] font-semibold">
          ← Kembali ke Daftar Invoice
        </Link>
      </div>
    )
  }

  const isUnpaid = invoice.status === 'pending' || invoice.status === 'partial'

  return (
    <div className="min-h-screen bg-[#FAFAF9] pb-28">
      {/* Top Bar */}
      <div className="bg-white border-b border-[#E5E5E0] px-4 py-3.5 sticky top-0 z-10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/invoices"
            className="p-1.5 -ml-1.5 rounded-lg text-gray-600 hover:bg-gray-100"
            aria-label="Kembali"
          >
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-base font-bold text-[#1A1A1A]">{invoice.invoice_number}</h1>
            <p className="text-xs text-gray-500">{formatDate(invoice.created_at)}</p>
          </div>
        </div>
        <button
          onClick={handleShare}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E5E0] text-xs font-semibold text-[#1A1A1A] hover:bg-gray-50"
        >
          <Share2 size={14} />
          Share
        </button>
      </div>

      <div className="p-4 space-y-4">
        {/* Status & Customer Info */}
        <div className="bg-white rounded-xl border border-[#E5E5E0] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500">Status Pembayaran</span>
            <StatusBadge status={invoice.status} />
          </div>

          <div className="pt-2 border-t border-gray-100 grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-gray-400">Pembeli</p>
              <p className="font-semibold text-[#1A1A1A] mt-0.5">
                {invoice.customer_name || 'Pelanggan Umum'}
              </p>
              {invoice.customer?.phone && (
                <p className="text-gray-500 mt-0.5">{invoice.customer.phone}</p>
              )}
            </div>
            {invoice.due_date && (
              <div>
                <p className="text-gray-400">Jatuh Tempo</p>
                <p className="font-semibold text-[#D97706] mt-0.5">
                  {formatDate(invoice.due_date)}
                </p>
              </div>
            )}
          </div>
          {invoice.notes && (
            <p className="text-xs text-gray-500 bg-gray-50 p-2.5 rounded-lg">
              Catatan: {invoice.notes}
            </p>
          )}
        </div>

        {/* Items Table */}
        <div className="bg-white rounded-xl border border-[#E5E5E0] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E5E5E0] bg-gray-50/70">
            <h2 className="text-sm font-bold text-[#1A1A1A]">Rincian Item</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#E5E5E0] text-gray-500">
                  <th className="text-left py-2.5 px-4 font-medium">Produk</th>
                  <th className="text-center py-2.5 px-2 font-medium">Qty</th>
                  <th className="text-right py-2.5 px-2 font-medium">Harga</th>
                  <th className="text-right py-2.5 px-4 font-medium">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(invoice.items ?? []).map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 px-4 font-medium text-[#1A1A1A]">{item.product_name}</td>
                    <td className="py-2.5 px-2 text-center text-gray-600">{item.quantity}</td>
                    <td className="py-2.5 px-2 text-right text-gray-600">
                      {formatCurrency(item.unit_price)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-semibold text-[#1A1A1A]">
                      {formatCurrency(item.subtotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="p-4 border-t border-[#E5E5E0] bg-gray-50/50 space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Total Tagihan</span>
              <span className="font-bold text-[#1A1A1A]">{formatCurrency(invoice.total_amount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Sudah Dibayar</span>
              <span className="font-semibold text-[#16A34A]">{formatCurrency(invoice.paid_amount)}</span>
            </div>
            {isUnpaid && remainingAmount > 0 && (
              <div className="flex justify-between pt-1.5 border-t border-gray-200">
                <span className="font-semibold text-[#D97706]">Sisa Tagihan</span>
                <span className="font-bold text-[#D97706]">{formatCurrency(remainingAmount)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        {invoice.status !== 'cancelled' && (
          <div className="space-y-2.5">
            {isUnpaid && (
              <button
                onClick={openPaymentSheet}
                className="w-full flex items-center justify-center gap-2 bg-[#16A34A] hover:bg-green-700 text-white font-semibold py-3.5 px-4 rounded-xl shadow-sm text-sm transition-colors"
              >
                <CreditCard size={18} />
                Bayar
              </button>
            )}

            <button
              onClick={() => setCancelDialogOpen(true)}
              className="w-full flex items-center justify-center gap-2 bg-white border border-red-200 text-[#DC2626] hover:bg-red-50 font-semibold py-3 px-4 rounded-xl text-sm transition-colors"
            >
              <XCircle size={16} />
              Batalkan Invoice
            </button>
          </div>
        )}

        {/* Bukti Pembayaran */}
        <div className="bg-white rounded-xl border border-[#E5E5E0] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E5E5E0] bg-gray-50/70">
            <h2 className="text-sm font-bold text-[#1A1A1A]">Bukti Pembayaran</h2>
          </div>

          {!invoice.payments || invoice.payments.length === 0 ? (
            <div className="p-6 text-center text-xs text-gray-400">
              <Clock size={24} className="mx-auto mb-1.5 text-gray-300" />
              Belum ada bukti pembayaran
            </div>
          ) : (
            <div className="divide-y divide-[#E5E5E0]">
              {invoice.payments.map((p) => {
                const proofMatch = p.notes?.match(/https?:\/\/\S+/)
                const proofUrl = proofMatch?.[0]
                const cleanNote = p.notes
                  ?.replace(/\s*\|\s*Bukti:\s*https?:\/\/\S+/i, '')
                  .replace(/^Bukti:\s*https?:\/\/\S+/i, '')
                  .trim()

                return (
                  <div key={p.id} className="p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={14} className="text-[#16A34A]" />
                        <span className="text-sm font-semibold text-[#1A1A1A]">
                          {formatCurrency(p.amount)}
                        </span>
                        <span className="text-[11px] uppercase px-2 py-0.5 rounded bg-gray-100 text-gray-600 font-medium">
                          {p.payment_method}
                        </span>
                      </div>
                      <span className="text-xs text-gray-400 shrink-0">{formatDate(p.created_at)}</span>
                    </div>
                    {cleanNote && <p className="text-xs text-gray-500">{cleanNote}</p>}
                    {proofUrl && (
                      <a
                        href={proofUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block rounded-lg overflow-hidden border border-[#E5E5E0] bg-gray-50"
                      >
                        <img
                          src={proofUrl}
                          alt="Bukti pembayaran"
                          className="w-full max-h-64 object-contain"
                        />
                      </a>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Sheet: Bayar */}
      {paymentSheetOpen && (
        <div className="fixed inset-0 z-[60] bg-black/50 flex items-end justify-center">
          <div className="bg-white w-full max-w-md rounded-t-2xl p-5 space-y-4 animate-in slide-in-from-bottom">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-[#1A1A1A]">Bayar Tagihan</h3>
              <button
                onClick={() => setPaymentSheetOpen(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleRecordPayment} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Jumlah Bayar (Sisa: {formatCurrency(remainingAmount)})
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">Rp</span>
                  <input
                    type="number"
                    min="1"
                    required
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#E5E5E0] text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  Metode Pembayaran
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { value: 'cash', label: 'Cash' },
                    { value: 'transfer', label: 'Transfer' },
                    { value: 'qris', label: 'QRIS' },
                  ] as { value: PaymentMethod; label: string }[]).map((m) => (
                    <button
                      key={m.value}
                      type="button"
                      onClick={() => setPayMethod(m.value)}
                      className={`py-2.5 rounded-lg border text-xs font-semibold transition-colors ${
                        payMethod === m.value
                          ? 'bg-[#16A34A] text-white border-[#16A34A]'
                          : 'bg-white text-gray-700 border-[#E5E5E0]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Catatan (Opsional)
                </label>
                <input
                  type="text"
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  placeholder="Contoh: Transfer BCA a.n. Budi"
                  className="w-full px-3 py-2.5 rounded-lg border border-[#E5E5E0] text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                />
              </div>

              <button
                type="submit"
                disabled={submittingPay}
                className="w-full bg-[#16A34A] hover:bg-green-700 disabled:opacity-60 text-white font-semibold py-3 rounded-xl text-sm"
              >
                {submittingPay ? 'Memproses...' : 'Konfirmasi Pembayaran'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Cancel Confirmation Dialog */}
      {cancelDialogOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-2xl p-5 space-y-4">
            <h3 className="text-base font-bold text-[#1A1A1A]">Batalkan Invoice?</h3>
            <p className="text-xs text-gray-600">
              Invoice <span className="font-semibold">{invoice.invoice_number}</span> akan ditandai
              sebagai dibatalkan. Tindakan ini tidak dapat diurungkan.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCancelDialogOpen(false)}
                className="flex-1 py-2.5 rounded-xl border border-[#E5E5E0] text-xs font-semibold text-gray-700"
              >
                Tutup
              </button>
              <button
                type="button"
                disabled={cancelling}
                onClick={handleCancelInvoice}
                className="flex-1 py-2.5 rounded-xl bg-[#DC2626] text-white text-xs font-semibold disabled:opacity-60"
              >
                {cancelling ? 'Membatalkan...' : 'Ya, Batalkan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
