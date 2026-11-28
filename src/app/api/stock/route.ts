import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const supabase = await createClient()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const product_id = searchParams.get('product_id')
  const status = searchParams.get('status')
  const expired_before = searchParams.get('expired_before')
  const page = parseInt(searchParams.get('page') ?? '1')
  const limit = 20
  const offset = (page - 1) * limit

  let query = supabase
    .from('stock_batches')
    .select(`
      *,
      product:products (id, name, unit, image_url, sell_price)
    `, { count: 'exact' })
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1)

  if (product_id) query = query.eq('product_id', product_id)
  if (status) query = query.eq('status', status)
  if (expired_before) query = query.lte('expired_date', expired_before)

  const { data, error, count } = await query

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({
    data,
    total: count ?? 0,
    page,
    limit,
  })
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json()
  const { product_id, quantity, buy_price, expired_date, received_date, batch_note } = body

  if (!product_id || !quantity || !buy_price || !expired_date) {
    return NextResponse.json({ error: 'product_id, quantity, buy_price, dan expired_date wajib diisi' }, { status: 400 })
  }

  // Create stock batch
  const { data: batch, error: batchError } = await supabase
    .from('stock_batches')
    .insert({
      product_id,
      quantity: Number(quantity),
      remaining_qty: Number(quantity),
      buy_price: Number(buy_price),
      expired_date,
      received_date: received_date ?? new Date().toISOString().split('T')[0],
      batch_note: batch_note ?? null,
      status: 'active',
      user_id: user.id,
    })
    .select()
    .single()

  if (batchError) {
    return NextResponse.json({ error: batchError.message }, { status: 500 })
  }

  // Update product stock: sum all active batch remaining_qty
  const { data: batches } = await supabase
    .from('stock_batches')
    .select('remaining_qty')
    .eq('product_id', product_id)
    .eq('status', 'active')

  const totalStock = (batches ?? []).reduce((sum: number, b: { remaining_qty: number }) => sum + b.remaining_qty, 0)

  await supabase
    .from('products')
    .update({ stock: totalStock, updated_at: new Date().toISOString() })
    .eq('id', product_id)
    .eq('user_id', user.id)

  return NextResponse.json({ data: batch }, { status: 201 })
}
