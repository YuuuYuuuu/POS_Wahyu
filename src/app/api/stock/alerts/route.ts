import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { getDaysUntilExpired } from '@/lib/utils'

export async function GET() {
  const supabase = await createClient()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const today = new Date()
  const in14Days = new Date(today)
  in14Days.setDate(today.getDate() + 14)

  // Fetch batches expiring within 14 days (including already expired)
  const { data: batches, error: batchError } = await supabase
    .from('stock_batches')
    .select(`
      *,
      product:products (id, name, unit, image_url, sell_price, slow_moving_days)
    `)
    .eq('user_id', user.id)
    .eq('status', 'active')
    .lte('expired_date', in14Days.toISOString().split('T')[0])
    .order('expired_date', { ascending: true })

  if (batchError) {
    return NextResponse.json({ error: batchError.message }, { status: 500 })
  }

  const critical: typeof batches = []
  const warning: typeof batches = []
  const soon: typeof batches = []
  const expired: typeof batches = []

  for (const batch of batches ?? []) {
    const days = getDaysUntilExpired(batch.expired_date)
    if (days === null) continue
    if (days < 0) expired.push(batch)
    else if (days <= 3) critical.push(batch)
    else if (days <= 7) warning.push(batch)
    else soon.push(batch)
  }

  // Fetch slow moving products (no sales in slow_moving_days)
  const { data: products } = await supabase
    .from('products')
    .select('*, category:categories(name)')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .gt('stock', 0)

  // Get last sold date per product from transaction_items
  const slowMoving: Array<{
    id: string
    name: string
    unit: string
    image_url: string | null
    stock: number
    slow_moving_days: number
    last_sold_at: string | null
    days_since_sold: number | null
  }> = []

  for (const product of products ?? []) {
    const threshold = product.slow_moving_days ?? 14
    const sinceDate = new Date()
    sinceDate.setDate(sinceDate.getDate() - threshold)

    const { data: recentItems } = await supabase
      .from('transaction_items')
      .select('id, transaction:transactions(created_at)')
      .eq('product_id', product.id)
      .gte('transactions.created_at', sinceDate.toISOString())
      .limit(1)

    if (!recentItems || recentItems.length === 0) {
      // Find last sold date
      const { data: lastItem } = await supabase
        .from('transaction_items')
        .select('transaction:transactions(created_at)')
        .eq('product_id', product.id)
        .order('transactions.created_at', { ascending: false })
        .limit(1)

      const lastSoldAt = lastItem?.[0]?.transaction
        ? (Array.isArray(lastItem[0].transaction) ? lastItem[0].transaction[0]?.created_at : (lastItem[0].transaction as { created_at: string })?.created_at)
        : null

      const daysSinceSold = lastSoldAt ? getDaysUntilExpired(lastSoldAt) : null

      slowMoving.push({
        id: product.id,
        name: product.name,
        unit: product.unit,
        image_url: product.image_url,
        stock: product.stock,
        slow_moving_days: threshold,
        last_sold_at: lastSoldAt,
        days_since_sold: daysSinceSold !== null ? Math.abs(daysSinceSold) : null,
      })
    }
  }

  return NextResponse.json({
    critical,
    warning,
    soon,
    expired,
    slowMoving,
  })
}
