'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Wallet,
  Receipt,
  AlertTriangle,
  Clock,
  TrendingDown,
  FileText,
  PackagePlus,
} from 'lucide-react'
import { useDashboardStats } from '@/hooks/use-dashboard-stats'
import { StatCard } from '@/components/dashboard/stat-card'
import { AlertCard } from '@/components/dashboard/alert-card'
import { formatCurrency, formatDate } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 11) return 'Selamat pagi'
  if (hour < 15) return 'Selamat siang'
  if (hour < 18) return 'Selamat sore'
  return 'Selamat malam'
}

interface RecentTransaction {
  id: string
  invoice_number: string
  customer_name: string | null
  total_amount: number
  status: 'paid' | 'pending' | 'partial' | 'cancelled'
  created_at: string
}

const statusLabel: Record<string, string> = {
  paid: 'Lunas',
  pending: 'Belum Bayar',
  partial: 'Bayar Sebagian',
  cancelled: 'Dibatalkan',
}

const statusColors: Record<string, string> = {
  paid: 'text-green-600 bg-green-50',
  pending: 'text-blue-600 bg-blue-50',
  partial: 'text-amber-600 bg-amber-50',
  cancelled: 'text-gray-500 bg-gray-100',
}

export default function DashboardPage() {
  const { data: stats, isLoading } = useDashboardStats()
  const router = useRouter()
  const [userName, setUserName] = useState<string>('')
  const [recentTransactions, setRecentTransactions] = useState<RecentTransaction[]>([])
  const [txLoading, setTxLoading] = useState(true)

  useEffect(() => {
    const supabase = createClient()

    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) {
        router.replace('/login')
        return
      }
      const name =
        data.user.user_metadata?.full_name ||
        data.user.email?.split('@')[0] ||
        'Pengguna'
      setUserName(name)
    })

    // Fetch recent transactions
    async function loadTransactions() {
      const sb = createClient()
      const {
        data: { user },
      } = await sb.auth.getUser()
      if (!user) return

      const { data } = await sb
        .from('transactions')
        .select('id, invoice_number, customer_name, total_amount, status, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(5)

      setRecentTransactions(data ?? [])
      setTxLoading(false)
    }

    loadTransactions()
  }, [router])

  const greeting = getGreeting()
  const today = formatDate(new Date())

  const hasAlerts =
    stats &&
    (stats.expiredCritical > 0 ||
      stats.expiredWarning > 0 ||
      stats.slowMoving > 0 ||
      stats.lowStock > 0 ||
      stats.unpaidInvoices > 0)

  return (
    <div className="min-h-screen bg-[#FAFAF9]">
      {/* Header */}
      <div className="bg-white border-b border-[#E5E5E0] px-4 pt-12 pb-4 safe-area-top">
        <p className="text-xs text-[#6B7280]">{today}</p>
        <h1 className="text-lg font-bold text-[#1A1A1A] mt-0.5">
          {greeting},{' '}
          <span className="text-[#16A34A]">{userName || '...'}</span>
        </h1>
      </div>

      <div className="px-4 py-4 space-y-5">
        {/* Stats Cards */}
        <section>
          <div className="grid grid-cols-2 gap-3">
            <StatCard
              icon={<Wallet className="w-5 h-5 text-[#16A34A]" />}
              label="Penjualan Hari Ini"
              value={
                isLoading
                  ? '...'
                  : formatCurrency(stats?.todaySales ?? 0)
              }
            />
            <StatCard
              icon={<Receipt className="w-5 h-5 text-blue-600" />}
              label="Transaksi Hari Ini"
              value={isLoading ? '...' : stats?.todayTransactions ?? 0}
            />
          </div>
        </section>

        {/* Alert Section */}
        {(isLoading || hasAlerts) && (
          <section>
            <h2 className="text-sm font-semibold text-[#1A1A1A] mb-2">
              Perlu Perhatian
            </h2>
            <div className="space-y-2">
              {isLoading ? (
                <div className="h-10 bg-gray-100 rounded-xl animate-pulse" />
              ) : (
                <>
                  {(stats?.expiredCritical ?? 0) > 0 && (
                    <AlertCard
                      variant="red"
                      icon={<AlertTriangle className="w-4 h-4 text-red-600" />}
                      label={`${stats!.expiredCritical} produk hampir/sudah kedaluwarsa (≤3 hari)`}
                      count={stats!.expiredCritical}
                      href="/dashboard/stock/alerts"
                    />
                  )}
                  {(stats?.expiredWarning ?? 0) > 0 && (
                    <AlertCard
                      variant="amber"
                      icon={<AlertTriangle className="w-4 h-4 text-amber-600" />}
                      label={`${stats!.expiredWarning} produk akan kedaluwarsa (≤7 hari)`}
                      count={stats!.expiredWarning}
                      href="/dashboard/stock/alerts"
                    />
                  )}
                  {(stats?.slowMoving ?? 0) > 0 && (
                    <AlertCard
                      variant="amber-light"
                      icon={<Clock className="w-4 h-4 text-yellow-700" />}
                      label={`${stats!.slowMoving} produk kurang laku`}
                      count={stats!.slowMoving}
                    />
                  )}
                  {(stats?.lowStock ?? 0) > 0 && (
                    <AlertCard
                      variant="orange"
                      icon={<TrendingDown className="w-4 h-4 text-orange-600" />}
                      label={`${stats!.lowStock} produk stok menipis`}
                      count={stats!.lowStock}
                      href="/dashboard/stock"
                    />
                  )}
                  {(stats?.unpaidInvoices ?? 0) > 0 && (
                    <AlertCard
                      variant="blue"
                      icon={<FileText className="w-4 h-4 text-blue-600" />}
                      label={`${stats!.unpaidInvoices} tagihan belum lunas`}
                      count={stats!.unpaidInvoices}
                      href="/dashboard/invoices"
                    />
                  )}
                </>
              )}
            </div>
          </section>
        )}

        {/* Quick Actions */}
        <section>
          <h2 className="text-sm font-semibold text-[#1A1A1A] mb-2">Aksi Cepat</h2>
          <div className="grid grid-cols-2 gap-3">
            <Link
              href="/dashboard/transactions/new"
              className="flex flex-col items-center justify-center gap-2 bg-[#16A34A] text-white rounded-2xl p-4 font-semibold text-sm active:scale-[0.97] transition-transform shadow-sm"
            >
              <span className="text-2xl">+</span>
              Transaksi Baru
            </Link>
            <Link
              href="/dashboard/stock/new"
              className="flex flex-col items-center justify-center gap-2 bg-white border border-[#E5E5E0] text-[#1A1A1A] rounded-2xl p-4 font-semibold text-sm active:scale-[0.97] transition-transform shadow-sm"
            >
              <PackagePlus className="w-6 h-6 text-[#16A34A]" />
              Barang Masuk
            </Link>
          </div>
        </section>

        {/* Recent Transactions */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-semibold text-[#1A1A1A]">Transaksi Terbaru</h2>
            <Link
              href="/dashboard/invoices"
              className="text-xs text-[#16A34A] font-medium"
            >
              Lihat semua →
            </Link>
          </div>

          <div className="bg-white rounded-2xl border border-[#E5E5E0] divide-y divide-[#E5E5E0] overflow-hidden">
            {txLoading ? (
              [...Array(3)].map((_, i) => (
                <div key={i} className="h-14 bg-gray-50 animate-pulse" />
              ))
            ) : recentTransactions.length === 0 ? (
              <div className="py-8 text-center text-[#6B7280] text-sm">
                <p>Belum ada transaksi hari ini</p>
              </div>
            ) : (
              recentTransactions.map((tx) => (
                <Link
                  key={tx.id}
                  href={`/dashboard/invoices/${tx.id}`}
                  className="flex items-center px-4 py-3 gap-3 active:bg-gray-50 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[#1A1A1A] truncate">
                      {tx.customer_name || 'Pelanggan Umum'}
                    </p>
                    <p className="text-xs text-[#6B7280]">{tx.invoice_number}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <p className="text-sm font-semibold text-[#1A1A1A]">
                      {formatCurrency(tx.total_amount)}
                    </p>
                    <span
                      className={[
                        'text-xs font-medium px-2 py-0.5 rounded-full',
                        statusColors[tx.status],
                      ].join(' ')}
                    >
                      {statusLabel[tx.status]}
                    </span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
