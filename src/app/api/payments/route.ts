import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  const supabase = await createClient()

  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json()
  const { transaction_id, amount, payment_method, notes } = body

  if (!transaction_id || !amount || !payment_method) {
    return NextResponse.json({ error: 'transaction_id, amount, payment_method wajib diisi' }, { status: 400 })
  }

  // Fetch transaction
  const { data: transaction, error: txError } = await supabase
    .from('transactions')
    .select('*')
    .eq('id', transaction_id)
    .eq('user_id', user.id)
    .single()

  if (txError || !transaction) {
    return NextResponse.json({ error: 'Transaksi tidak ditemukan' }, { status: 404 })
  }

  if (transaction.status === 'cancelled') {
    return NextResponse.json({ error: 'Transaksi sudah dibatalkan' }, { status: 400 })
  }

  // Create payment record
  const { data: payment, error: paymentError } = await supabase
    .from('payments')
    .insert({
      transaction_id,
      amount: Number(amount),
      payment_method,
      notes: notes ?? null,
    })
    .select()
    .single()

  if (paymentError) {
    return NextResponse.json({ error: paymentError.message }, { status: 500 })
  }

  // Update paid_amount
  const newPaidAmount = transaction.paid_amount + Number(amount)
  const newStatus = newPaidAmount >= transaction.total_amount ? 'paid' : 'partial'

  await supabase
    .from('transactions')
    .update({ paid_amount: newPaidAmount, status: newStatus })
    .eq('id', transaction_id)

  return NextResponse.json({ data: payment }, { status: 201 })
}
