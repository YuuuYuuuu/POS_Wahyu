import { Receipt, CheckCircle2, Clock } from 'lucide-react'
import { prisma } from '@/lib/prisma'
import { formatCurrency, formatDate } from '@/lib/utils'
import { PublicPaymentConfirm } from '@/components/invoice/public-payment-confirm'
import type { TransactionStatus } from '@/types'

export const dynamic = 'force-dynamic'

const UUID_EXTRACT_REGEX = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i

function StatusBadge({ status }: { status: TransactionStatus }) {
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

export default async function PublicInvoicePreviewPage({
  params,
}: {
  params: { id: string }
}) {
  const decodedId = decodeURIComponent(params.id)
  const validId = decodedId.match(UUID_EXTRACT_REGEX)?.[0] ?? null

  const invoice = validId
    ? await prisma.transaction.findUnique({
        where: { id: validId },
        include: {
          customer: {
            select: { name: true, phone: true },
          },
          items: {
            orderBy: { id: 'asc' },
          },
          payments: {
            orderBy: { created_at: 'desc' },
          },
        },
      })
    : null

  if (!invoice) {
    return (
      <div className="min-h-screen bg-[#FAFAF9] flex flex-col items-center justify-center p-6 text-center">
        <Receipt size={44} className="text-gray-300 mb-3" />
        <h1 className="text-base font-bold text-[#1A1A1A]">Invoice tidak ditemukan</h1>
        <p className="text-xs text-gray-500 mt-1">
          Link invoice tidak valid atau transaksi telah dihapus.
        </p>
      </div>
    )
  }

  const totalAmount = Number(invoice.total_amount)
  const paidAmount = Number(invoice.paid_amount)
  const remainingAmount = Math.max(0, totalAmount - paidAmount)
  const isUnpaid = invoice.status === 'pending' || invoice.status === 'partial'

  return (
    <div className="min-h-screen bg-[#FAFAF9] py-6 px-4">
      <div className="max-w-md mx-auto space-y-4">
        {/* Header */}
        <div className="bg-white rounded-xl border border-[#E5E5E0] p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-[#16A34A]">Ada Aja</p>
            <h1 className="text-base font-bold text-[#1A1A1A] mt-0.5">
              {invoice.invoice_number}
            </h1>
            <p className="text-xs text-gray-500">{formatDate(invoice.created_at)}</p>
          </div>
          <StatusBadge status={invoice.status as TransactionStatus} />
        </div>

        {/* Customer Info */}
        <div className="bg-white rounded-xl border border-[#E5E5E0] p-4 grid grid-cols-2 gap-3 text-xs">
          <div>
            <p className="text-gray-400">Pembeli</p>
            <p className="font-semibold text-[#1A1A1A] mt-0.5">
              {invoice.customer_name || invoice.customer?.name || 'Pelanggan Umum'}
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

        {/* Items */}
        <div className="bg-white rounded-xl border border-[#E5E5E0] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E5E5E0] bg-gray-50/70">
            <h2 className="text-sm font-bold text-[#1A1A1A]">Rincian Item</h2>
          </div>

          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#E5E5E0] text-gray-400">
                <th className="text-left font-medium py-2.5 px-4">Produk</th>
                <th className="text-center font-medium py-2.5 px-2">Qty</th>
                <th className="text-right font-medium py-2.5 px-2">Harga</th>
                <th className="text-right font-medium py-2.5 px-4">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {invoice.items.map((item) => (
                <tr key={item.id}>
                  <td className="py-2.5 px-4 font-medium text-[#1A1A1A]">{item.product_name}</td>
                  <td className="py-2.5 px-2 text-center text-gray-600">{item.quantity}</td>
                  <td className="py-2.5 px-2 text-right text-gray-600">
                    {formatCurrency(Number(item.unit_price))}
                  </td>
                  <td className="py-2.5 px-4 text-right font-semibold text-[#1A1A1A]">
                    {formatCurrency(Number(item.subtotal))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="p-4 border-t border-[#E5E5E0] bg-gray-50/50 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-gray-500">Total Tagihan</span>
              <span className="font-bold text-[#1A1A1A]">{formatCurrency(totalAmount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Sudah Dibayar</span>
              <span className="font-semibold text-[#16A34A]">{formatCurrency(paidAmount)}</span>
            </div>
            {isUnpaid && remainingAmount > 0 && (
              <div className="flex justify-between pt-1.5 border-t border-gray-200">
                <span className="font-semibold text-[#D97706]">Sisa Tagihan</span>
                <span className="font-bold text-[#D97706]">{formatCurrency(remainingAmount)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Payment History */}
        <div className="bg-white rounded-xl border border-[#E5E5E0] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E5E5E0] bg-gray-50/70 flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#1A1A1A]">Riwayat Pembayaran</h2>
            <span className="text-xs text-gray-500">{invoice.payments.length}x</span>
          </div>

          {invoice.payments.length === 0 ? (
            <div className="p-6 text-center text-xs text-gray-400">
              <Clock size={24} className="mx-auto mb-1.5 text-gray-300" />
              Belum ada pembayaran tercatat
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
                  <div key={p.id} className="p-3.5 flex items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={14} className="text-[#16A34A]" />
                        <span className="text-sm font-semibold text-[#1A1A1A]">
                          {formatCurrency(Number(p.amount))}
                        </span>
                        <span className="text-[11px] uppercase px-2 py-0.5 rounded bg-gray-100 text-gray-600 font-medium">
                          {p.payment_method}
                        </span>
                      </div>
                      {cleanNote && <p className="text-xs text-gray-500 mt-1">{cleanNote}</p>}
                      {proofUrl && (
                        <a
                          href={proofUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block text-xs font-medium text-[#16A34A] hover:underline mt-1"
                        >
                          Lihat Bukti Pembayaran
                        </a>
                      )}
                    </div>
                    <span className="text-xs text-gray-400 shrink-0">{formatDate(p.created_at)}</span>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Konfirmasi Pembayaran */}
        {isUnpaid && remainingAmount > 0 && (
          <PublicPaymentConfirm
            invoiceId={invoice.id}
            remainingAmount={remainingAmount}
          />
        )}
      </div>
    </div>
  )
}
