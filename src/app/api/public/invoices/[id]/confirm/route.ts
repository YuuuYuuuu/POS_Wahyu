import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { prisma } from '@/lib/prisma'

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const ALLOWED_METHODS = new Set(['cash', 'transfer', 'qris'])

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!UUID_REGEX.test(params.id)) {
      return NextResponse.json({ error: 'ID invoice tidak valid' }, { status: 400 })
    }

    const formData = await request.formData()
    const proof = formData.get('proof') as File | null
    const rawMethod = (formData.get('payment_method') as string) || 'transfer'
    const paymentMethod = ALLOWED_METHODS.has(rawMethod) ? rawMethod : 'transfer'
    const rawNotes = ((formData.get('notes') as string) || '').trim()

    if (!proof || proof.size === 0) {
      return NextResponse.json(
        { error: 'Bukti pelunasan wajib diunggah' },
        { status: 400 }
      )
    }

    if (!proof.type.startsWith('image/')) {
      return NextResponse.json(
        { error: 'File bukti harus berupa gambar' },
        { status: 400 }
      )
    }

    if (proof.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'Ukuran gambar maksimal 5MB' },
        { status: 400 }
      )
    }

    const invoice = await prisma.transaction.findUnique({
      where: { id: params.id },
    })

    if (!invoice) {
      return NextResponse.json({ error: 'Invoice tidak ditemukan' }, { status: 404 })
    }

    if (invoice.status === 'cancelled') {
      return NextResponse.json(
        { error: 'Invoice sudah dibatalkan' },
        { status: 400 }
      )
    }

    if (invoice.status === 'paid') {
      return NextResponse.json(
        { error: 'Invoice ini sudah lunas' },
        { status: 400 }
      )
    }

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    const ext = proof.name.split('.').pop() || 'jpg'
    const fileName = `payment-proofs/${invoice.id}/${Date.now()}.${ext}`
    const buffer = new Uint8Array(await proof.arrayBuffer())

    const { error: uploadError } = await supabaseAdmin.storage
      .from('product-images')
      .upload(fileName, buffer, {
        contentType: proof.type,
        upsert: false,
      })

    if (uploadError) {
      console.error('Upload proof error:', uploadError)
      return NextResponse.json(
        { error: 'Gagal mengunggah bukti pelunasan' },
        { status: 500 }
      )
    }

    const { data: urlData } = supabaseAdmin.storage
      .from('product-images')
      .getPublicUrl(fileName)

    const proofUrl = urlData.publicUrl
    const noteText = rawNotes
      ? `${rawNotes} | Bukti: ${proofUrl}`
      : `Bukti: ${proofUrl}`

    const remainingAmount = Math.max(
      0,
      Number(invoice.total_amount) - Number(invoice.paid_amount)
    )

    await prisma.$transaction([
      prisma.payment.create({
        data: {
          transaction_id: invoice.id,
          amount: remainingAmount,
          payment_method: paymentMethod as 'cash' | 'transfer' | 'qris',
          notes: noteText,
        },
      }),
      prisma.transaction.update({
        where: { id: invoice.id },
        data: {
          paid_amount: invoice.total_amount,
          status: 'paid',
        },
      }),
    ])

    return NextResponse.json({
      data: {
        status: 'paid',
        proof_url: proofUrl,
      },
    })
  } catch (error) {
    console.error('Public confirm payment error:', error)
    return NextResponse.json(
      { error: 'Terjadi kesalahan saat memproses konfirmasi' },
      { status: 500 }
    )
  }
}
