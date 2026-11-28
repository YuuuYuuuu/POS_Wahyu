import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const supabase = await createClient()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status')
  const date_from = searchParams.get('date_from')
  const date_to = searchParams.get('date_to')
  const page = parseInt(searchParams.get('page') ?? '1')
  const limit = 20
  const offset = (page - 1) * limit

  let query = supabase
    .from('transactions')
    .select(`
      *,
      items:transaction_items (
        id, product_name, quantity, unit_price, subtotal
      )
    `, { count: 'exact' })
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1)

  if (status && status !== 'all') query = query.eq('status', status)
  if (date_from) query = query.gte('created_at', date_from)
  if (date_to) query = query.lte('created_at', date_to)

  const { data, error, count } = await query

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ data, total: count ?? 0, page, limit })
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json()
  const {
    customer_name,
    customer_id,
    items,
    paid_amount = 0,
    payment_method,
    notes,
    due_date,
  } = body

  if (!items || items.length === 0) {
    return NextResponse.json({ error: 'Items tidak boleh kosong' }, { status: 400 })
  }

  // Generate invoice number
  const now = new Date()
  const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
  const suffix = String(Math.floor(Math.random() * 900) + 100)
  const invoice_number = `INV-${dateStr}-${suffix}`

  // Calculate total
  const total_amount = items.reduce(
    (sum: number, item: { quantity: number; unit_price: number }) =>
      sum + item.quantity * item.unit_price,
    0
  )

  const paidNum = Number(paid_amount)
  const status = paidNum >= total_amount ? 'paid' : due_date ? 'pending' : 'pending'

  // Create transaction
  const { data: transaction, error: txError } = await supabase
    .from('transactions')
    .insert({
      invoice_number,
      customer_id: customer_id ?? null,
      customer_name: customer_name ?? null,
      status,
      total_amount,
      paid_amount: paidNum,
      notes: notes ?? null,
      due_date: due_date ?? null,
      user_id: user.id,
    })
    .select()
    .single()

  if (txError) {
    return NextResponse.json({ error: txError.message }, { status: 500 })
  }

  // Create transaction items + deduct stock (FIFO)
  for (const item of items as Array<{
    product_id: string
    product_name: string
    quantity: number
    unit_price: number
  }>) {
    const subtotal = item.quantity * item.unit_price

    await supabase.from('transaction_items').insert({
      transaction_id: transaction.id,
      product_id: item.product_id,
      product_name: item.product_name,
      quantity: item.quantity,
      unit_price: item.unit_price,
      subtotal,
      batch_id: null,
    })

    // FIFO deduction: earliest expiry first
    let remainingDeduct = item.quantity
    const { data: activeBatches } = await supabase
      .from('stock_batches')
      .select('*')
      .eq('product_id', item.product_id)
      .eq('status', 'active')
      .gt('remaining_qty', 0)
      .order('expired_date', { ascending: true })

    for (const batch of activeBatches ?? []) {
      if (remainingDeduct <= 0) break
      const deduct = Math.min(remainingDeduct, batch.remaining_qty)
      const newRemaining = batch.remaining_qty - deduct
      const newStatus = newRemaining === 0 ? 'depleted' : 'active'
      await supabase
        .from('stock_batches')
        .update({ remaining_qty: newRemaining, status: newStatus })
        .eq('id', batch.id)
      remainingDeduct -= deduct
    }

    // Update product stock
    const { data: batches } = await supabase
      .from('stock_batches')
      .select('remaining_qty')
      .eq('product_id', item.product_id)
      .eq('status', 'active')

    const totalStock = (batches ?? []).reduce(
      (sum: number, b: { remaining_qty: number }) => sum + b.remaining_qty,
      0
    )

    await supabase
      .from('products')
      .update({ stock: totalStock, updated_at: new Date().toISOString() })
      .eq('id', item.product_id)
  }

  // Record payment if paid_amount > 0
  if (paidNum > 0 && payment_method) {
    await supabase.from('payments').insert({
      transaction_id: transaction.id,
      amount: paidNum,
      payment_method,
      notes: null,
    })
  }

  return NextResponse.json({ data: transaction }, { status: 201 })
}
