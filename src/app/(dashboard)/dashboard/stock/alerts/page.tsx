'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { ArrowLeft, RefreshCw, AlertTriangle, Clock, PackageX, CheckCircle2 } from 'lucide-react'
import { useStock } from '@/hooks/use-stock'
import { formatDate, getDaysUntilExpired } from '@/lib/utils'
import type { StockBatch } from '@/types'

interface AlertProductItem {
  id: string
  name: string
  unit: string
  image_url: string | null
  sell_price?: number
}

interface AlertBatchItem extends Omit<StockBatch, 'product'> {
  product?: AlertProductItem
}

function ProductThumb({ imageUrl, name }: { imageUrl: string | null | undefined; name: string }) {
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={name}
        className="w-11 h-11 rounded-lg object-cover border border-[#E5E5E0] shrink-0"
      />
    )
  }
  return (
    <div className="w-11 h-11 rounded-lg bg-gray-100 border border-[#E5E5E0] flex items-center justify-center text-xs font-bold text-gray-500 shrink-0">
      {name.slice(0, 2).toUpperCase()}
    </div>
  )
}

function AlertSection({
  title,
  subtitle,
  borderClass,
  badgeClass,
  batches,
  suggestedAction,
}: {
  title: string
  subtitle: string
  borderClass: string
  badgeClass: string
  batches: AlertBatchItem[]
  suggestedAction: string
}) {
  if (batches.length === 0) return null

  return (
    <section className={`bg-white rounded-xl border-2 ${borderClass} overflow-hidden`}>
      <div className="px-4 py-3 border-b border-[#E5E5E0] flex items-center justify-between bg-gray-50/60">
        <div>
          <h2 className="text-sm font-bold text-[#1A1A1A]">{title}</h2>
          <p className="text-xs text-gray-500">{subtitle}</p>
        </div>
        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${badgeClass}`}>
          {batches.length} batch
        </span>
      </div>

      <div className="divide-y divide-[#E5E5E0]">
        {batches.map((batch) => {
          const days = getDaysUntilExpired(batch.expired_date as string | null)
          const name = batch.product?.name ?? 'Produk'
          const unit = batch.product?.unit ?? 'pcs'

          return (
            <div key={batch.id} className="p-3.5 flex items-center gap-3">
              <ProductThumb imageUrl={batch.product?.image_url} name={name} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-[#1A1A1A] truncate">{name}</p>
                <p className="text-xs text-gray-500 mt-0.5">
                  Exp: {formatDate(batch.expired_date as string)}{' '}
                  {days !== null && (
                    <span className="font-semibold">
                      ({days < 0 ? `lewat ${Math.abs(days)}h` : days === 0 ? 'hari ini' : `${days}h lagi`})
                    </span>
                  )}
                </p>
                <p className="text-[11px] text-gray-600 mt-1 bg-gray-50 inline-block px-2 py-0.5 rounded">
                  Saran: {suggestedAction}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-[11px] text-gray-400">Sisa</p>
                <p className="text-sm font-bold text-[#1A1A1A]">
                  {batch.remaining_qty} {unit}
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

export default function StockAlertsPage() {
  const { alerts, loading, fetchAlerts } = useStock()

  useEffect(() => {
    fetchAlerts()
  }, [fetchAlerts])

  const critical = (alerts?.critical ?? []) as AlertBatchItem[]
  const warning = (alerts?.warning ?? []) as AlertBatchItem[]
  const soon = (alerts?.soon ?? []) as AlertBatchItem[]
  const expired = (alerts?.expired ?? []) as AlertBatchItem[]
  const slowMoving = alerts?.slowMoving ?? []

  const totalAlerts = critical.length + warning.length + soon.length + expired.length + slowMoving.length

  return (
    <div className="min-h-screen bg-[#FAFAF9] pb-24">
      {/* Header */}
      <div className="bg-white border-b border-[#E5E5E0] px-4 py-3.5 sticky top-0 z-10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/stock"
            className="p-1.5 -ml-1.5 rounded-lg text-gray-600 hover:bg-gray-100"
            aria-label="Kembali"
          >
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-base font-bold text-[#1A1A1A]">Peringatan Stok</h1>
            <p className="text-xs text-gray-500">Alert expired & produk kurang laku</p>
          </div>
        </div>
        <button
          onClick={() => fetchAlerts()}
          className="p-2 rounded-lg text-gray-500 hover:bg-gray-100"
          aria-label="Refresh"
        >
          <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      <div className="p-4 space-y-4">
        {loading && !alerts ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-xl border border-[#E5E5E0] p-4 animate-pulse">
                <div className="h-4 bg-gray-200 rounded w-1/3 mb-3" />
                <div className="h-12 bg-gray-100 rounded w-full" />
              </div>
            ))}
          </div>
        ) : totalAlerts === 0 ? (
          <div className="bg-white rounded-xl border border-[#E5E5E0] p-8 text-center">
            <CheckCircle2 size={44} className="mx-auto text-[#16A34A] mb-3" />
            <p className="font-semibold text-[#1A1A1A]">Semua Stok Aman!</p>
            <p className="text-xs text-gray-500 mt-1">
              Tidak ada produk yang mendekati kadaluarsa atau kurang laku saat ini.
            </p>
          </div>
        ) : (
          <>
            {expired.length > 0 && (
              <AlertSection
                title="Sudah Expired"
                subtitle="Batch aktif yang telah melewati tanggal kadaluarsa"
                borderClass="border-[#DC2626]"
                badgeClass="bg-red-100 text-[#DC2626]"
                batches={expired}
                suggestedAction="Segera tarik dari etalase / musnahkan"
              />
            )}

            <AlertSection
              title="Kritis (≤ 3 hari)"
              subtitle="Segera habiskan sebelum kadaluarsa"
              borderClass="border-[#DC2626]"
              badgeClass="bg-red-100 text-[#DC2626]"
              batches={critical}
              suggestedAction="Beri diskon cepat atau buat paket promo"
            />

            <AlertSection
              title="Waspada (≤ 7 hari)"
              subtitle="Prioritaskan penjualan minggu ini"
              borderClass="border-[#D97706]"
              badgeClass="bg-amber-100 text-[#D97706]"
              batches={warning}
              suggestedAction="Letakkan di rak depan (FIFO)"
            />

            <AlertSection
              title="Perhatian (≤ 14 hari)"
              subtitle="Pantau pergerakan stok batch ini"
              borderClass="border-orange-400"
              badgeClass="bg-orange-100 text-orange-700"
              batches={soon}
              suggestedAction="Tunda restock produk ini sementara"
            />

            {/* Slow Moving Section */}
            {slowMoving.length > 0 && (
              <section className="bg-white rounded-xl border-2 border-gray-300 overflow-hidden">
                <div className="px-4 py-3 border-b border-[#E5E5E0] flex items-center justify-between bg-gray-50/60">
                  <div className="flex items-center gap-2">
                    <Clock size={16} className="text-gray-600" />
                    <div>
                      <h2 className="text-sm font-bold text-[#1A1A1A]">Kurang Laku</h2>
                      <p className="text-xs text-gray-500">Tidak terjual melebihi batas hari produk</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-gray-200 text-gray-700">
                    {slowMoving.length} produk
                  </span>
                </div>

                <div className="divide-y divide-[#E5E5E0]">
                  {slowMoving.map((item) => (
                    <div key={item.id} className="p-3.5 flex items-center gap-3">
                      <ProductThumb imageUrl={item.image_url} name={item.name} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-[#1A1A1A] truncate">{item.name}</p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {item.last_sold_at
                            ? `Terakhir terjual: ${formatDate(item.last_sold_at)} (${item.days_since_sold ?? '-'}h lalu)`
                            : `Belum pernah terjual (batas ${item.slow_moving_days}h)`}
                        </p>
                        <p className="text-[11px] text-gray-600 mt-1 bg-gray-50 inline-block px-2 py-0.5 rounded">
                          Saran: Evaluasi harga atau jadikan bundling
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-[11px] text-gray-400">Stok</p>
                        <p className="text-sm font-bold text-[#1A1A1A]">
                          {item.stock} {item.unit}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        {/* Quick link to stock */}
        <div className="pt-2 flex gap-2">
          <Link
            href="/dashboard/stock"
            className="flex-1 text-center py-2.5 px-3 rounded-xl border border-[#E5E5E0] bg-white text-xs font-semibold text-[#1A1A1A]"
          >
            Lihat Semua Stok
          </Link>
          <Link
            href="/dashboard/stock/new"
            className="flex-1 text-center py-2.5 px-3 rounded-xl bg-[#16A34A] text-white text-xs font-semibold"
          >
            + Barang Masuk
          </Link>
        </div>
      </div>
    </div>
  )
}
