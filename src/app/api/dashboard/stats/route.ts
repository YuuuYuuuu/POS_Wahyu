import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { startOfDay, endOfDay, addDays } from 'date-fns'

export async function GET() {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const now = new Date()
    const todayStart = startOfDay(now).toISOString()
    const todayEnd = endOfDay(now).toISOString()
    const in3Days = addDays(now, 3).toISOString().split('T')[0]
    const in7Days = addDays(now, 7).toISOString().split('T')[0]
    const today = now.toISOString().split('T')[0]

    // Today's sales & transactions
    const { data: todayTxns } = await supabase
      .from('transactions')
      .select('total_amount, status')
      .eq('user_id', user.id)
      .gte('created_at', todayStart)
      .lte('created_at', todayEnd)
      .in('status', ['paid', 'partial'])

    const todaySales = (todayTxns ?? []).reduce(
      (sum, t) => sum + (Number(t.total_amount) || 0),
      0
    )
    const todayTransactions = todayTxns?.length ?? 0

    // Expired critical: batches expiring within 3 days (or already expired)
    const { count: expiredCritical } = await supabase
      .from('stock_batches')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('status', 'active')
      .gt('remaining_qty', 0)
      .lte('expired_date', in3Days)

    // Expired warning: batches expiring between 4 and 7 days
    const { count: expiredWarning } = await supabase
      .from('stock_batches')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('status', 'active')
      .gt('remaining_qty', 0)
      .gt('expired_date', in3Days)
      .lte('expired_date', in7Days)
      .gte('expired_date', today)

    // Active products for lowStock and slowMoving calculations
    const { data: products } = await supabase
      .from('products')
      .select('id, stock, min_stock, slow_moving_days')
      .eq('user_id', user.id)
      .eq('is_active', true)

    const lowStock = (products ?? []).filter(
      (p) => p.stock <= p.min_stock
    ).length

    // Slow moving: products where last sold > slow_moving_days ago (or never sold)
    let slowMoving = 0
    if (products && products.length > 0) {
      const productIds = products.map((p) => p.id)
      const { data: recentSales } = await supabase
        .from('transaction_items')
        .select('product_id, transactions!inner(created_at, status)')
        .in('product_id', productIds)
        .neq('transactions.status', 'cancelled')

      const lastSoldMap = new Map<string, number>()
      for (const item of recentSales ?? []) {
        if (!item.product_id) continue
        const tx = item.transactions as unknown as { created_at: string } | null
        if (!tx?.created_at) continue
        const ts = new Date(tx.created_at).getTime()
        const prev = lastSoldMap.get(item.product_id) ?? 0
        if (ts > prev) lastSoldMap.set(item.product_id, ts)
      }

      const nowMs = now.getTime()
      for (const product of products) {
        const days = product.slow_moving_days ?? 14
        const cutoffMs = nowMs - days * 24 * 60 * 60 * 1000
        const lastTs = lastSoldMap.get(product.id)
        if (!lastTs || lastTs < cutoffMs) {
          slowMoving++
        }
      }
    }

    // Unpaid invoices
    const { count: unpaidInvoices } = await supabase
      .from('transactions')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .in('status', ['pending', 'partial'])

    return NextResponse.json({
      todaySales,
      todayTransactions,
      expiredCritical: expiredCritical ?? 0,
      expiredWarning: expiredWarning ?? 0,
      slowMoving,
      lowStock,
      unpaidInvoices: unpaidInvoices ?? 0,
    })
  } catch (error) {
    console.error('Dashboard stats error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
