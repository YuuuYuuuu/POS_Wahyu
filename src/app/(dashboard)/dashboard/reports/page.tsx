'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import Link from 'next/link'
import {
  TrendingUp,
  Receipt,
  AlertTriangle,
  Clock,
  Wallet,
  Settings,
  Trophy,
} from 'lucide-react'
import { PageHeader } from '@/components/layout/page-header'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ExpiredBadge } from '@/components/ui/expired-badge'
import { formatCurrency } from '@/lib/utils'

type Period = 'today' | '7days' | 'month'

interface ReportData {
  summary: {
    totalSales: number
    grossProfit: number
    transactionCount: number
    totalUnpaid: number
  }
  topProducts: Array<{
    name: string
    qty: number
    revenue: number
  }>
  expiringBatches: Array<{
    id: string
    product_name: string
    remaining_qty: number
    unit: string
    expired_date: string
    estimated_loss: number
  }>
  slowMovingProducts: Array<{
    id: string
    name: string
    stock: number
    unit: string
    last_sold_date: string | null
  }>
}

export default function ReportsPage() {
  const [period, setPeriod] = useState<Period>('today')

  const { data, isLoading } = useQuery<ReportData>({
    queryKey: ['reports', period],
    queryFn: async () => {
      const res = await fetch(`/api/reports?period=${period}`)
      if (!res.ok) throw new Error('Gagal memuat laporan')
      const json = await res.json()
      return json.data
    },
  })

  return (
    <div className="min-h-screen bg-[#FAFAF9]">
      <PageHeader
        title="Laporan"
        action={
          <Link href="/dashboard/settings">
            <Button variant="ghost" size="icon" aria-label="Pengaturan">
              <Settings className="h-5 w-5 text-[#737373]" />
            </Button>
          </Link>
        }
      />

      <div className="p-4 space-y-4">
        {/* Filter Periode */}
        <div className="grid grid-cols-3 gap-2 bg-white p-1 rounded-xl border border-[#E5E5E0]">
          {[
            { key: 'today', label: 'Hari Ini' },
            { key: '7days', label: '7 Hari' },
            { key: 'month', label: 'Bulan Ini' },
          ].map((item) => (
            <button
              key={item.key}
              onClick={() => setPeriod(item.key as Period)}
              className={`py-2 text-sm font-medium rounded-lg transition-colors ${
                period === item.key
                  ? 'bg-[#16A34A] text-white'
                  : 'text-[#737373] hover:text-[#1A1A1A]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-28 w-full rounded-xl" />
            <Skeleton className="h-40 w-full rounded-xl" />
            <Skeleton className="h-40 w-full rounded-xl" />
          </div>
        ) : (
          <>
            {/* Ringkasan Keuangan */}
            <div className="grid grid-cols-2 gap-3">
              <Card className="border-[#E5E5E0]">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 text-[#737373] text-xs mb-1">
                    <TrendingUp className="h-4 w-4 text-[#16A34A]" />
                    <span>Omzet</span>
                  </div>
                  <p className="text-lg font-bold text-[#1A1A1A]">
                    {formatCurrency(data?.summary.totalSales ?? 0)}
                  </p>
                </CardContent>
              </Card>

              <Card className="border-[#E5E5E0]">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 text-[#737373] text-xs mb-1">
                    <Wallet className="h-4 w-4 text-[#16A34A]" />
                    <span>Laba Kotor</span>
                  </div>
                  <p className="text-lg font-bold text-[#16A34A]">
                    {formatCurrency(data?.summary.grossProfit ?? 0)}
                  </p>
                </CardContent>
              </Card>

              <Card className="border-[#E5E5E0]">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 text-[#737373] text-xs mb-1">
                    <Receipt className="h-4 w-4 text-blue-600" />
                    <span>Transaksi</span>
                  </div>
                  <p className="text-lg font-bold text-[#1A1A1A]">
                    {data?.summary.transactionCount ?? 0}
                  </p>
                </CardContent>
              </Card>

              <Card className="border-[#E5E5E0]">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 text-[#737373] text-xs mb-1">
                    <Clock className="h-4 w-4 text-amber-600" />
                    <span>Piutang</span>
                  </div>
                  <p className="text-lg font-bold text-amber-600">
                    {formatCurrency(data?.summary.totalUnpaid ?? 0)}
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Produk Terlaris */}
            <Card className="border-[#E5E5E0]">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-amber-500" />
                  Produk Terlaris
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {data?.topProducts.length ? (
                  data.topProducts.map((p, idx) => (
                    <div
                      key={p.name}
                      className="flex items-center justify-between text-sm border-b border-[#E5E5E0] last:border-0 pb-2 last:pb-0"
                    >
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-green-50 text-[#16A34A] text-xs font-semibold flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <span className="font-medium text-[#1A1A1A]">{p.name}</span>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-[#1A1A1A]">
                          {formatCurrency(p.revenue)}
                        </p>
                        <p className="text-xs text-[#737373]">{p.qty} terjual</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-[#737373] text-center py-3">
                    Belum ada transaksi pada periode ini
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Laporan Expired */}
            <Card className="border-[#E5E5E0]">
              <CardHeader className="pb-2 flex flex-row items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-red-600" />
                  Batch Mendekati Expired
                </CardTitle>
                <Link
                  href="/dashboard/stock/alerts"
                  className="text-xs text-[#16A34A] font-medium"
                >
                  Lihat Semua
                </Link>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {data?.expiringBatches.length ? (
                  data.expiringBatches.slice(0, 5).map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center justify-between text-sm border-b border-[#E5E5E0] last:border-0 pb-2 last:pb-0"
                    >
                      <div>
                        <p className="font-medium text-[#1A1A1A]">
                          {b.product_name}
                        </p>
                        <p className="text-xs text-[#737373]">
                          Sisa {b.remaining_qty} {b.unit} • Potensi rugi{' '}
                          {formatCurrency(b.estimated_loss)}
                        </p>
                      </div>
                      <ExpiredBadge expiredDate={b.expired_date} />
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-[#737373] text-center py-3">
                    Tidak ada batch mendekati expired
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Produk Kurang Laku */}
            <Card className="border-[#E5E5E0]">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  <Clock className="h-4 w-4 text-amber-600" />
                  Produk Kurang Laku
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {data?.slowMovingProducts.length ? (
                  data.slowMovingProducts.slice(0, 5).map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between text-sm border-b border-[#E5E5E0] last:border-0 pb-2 last:pb-0"
                    >
                      <span className="font-medium text-[#1A1A1A]">{p.name}</span>
                      <span className="text-xs text-amber-700 bg-amber-50 px-2 py-1 rounded-full">
                        Stok: {p.stock} {p.unit}
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-[#737373] text-center py-3">
                    Semua produk terjual lancar
                  </p>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  )
}
