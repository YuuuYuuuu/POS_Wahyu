import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const categoryId = searchParams.get('category_id') || ''
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const offset = (page - 1) * limit

    let query = supabase
      .from('products')
      .select(
        `
        *,
        categories(id, name),
        stock_batches(expired_date, remaining_qty, status),
        transaction_items(transactions(created_at, status))
      `,
        { count: 'exact' }
      )
      .eq('user_id', user.id)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (search) {
      query = query.ilike('name', `%${search}%`)
    }

    if (categoryId) {
      query = query.eq('category_id', categoryId)
    }

    const { data, error, count } = await query

    if (error) throw error

    // Post-process: compute nearest_expired and last_sold_date
    const products = (data ?? []).map((product) => {
      const activeBatches = (product.stock_batches ?? []).filter(
        (b: { status: string; remaining_qty: number; expired_date: string | null }) =>
          b.status === 'active' && b.remaining_qty > 0 && b.expired_date
      )
      const sortedBatches = activeBatches.sort(
        (a: { expired_date: string }, b: { expired_date: string }) =>
          new Date(a.expired_date).getTime() - new Date(b.expired_date).getTime()
      )
      const nearestExpired = sortedBatches[0]?.expired_date ?? null

      const txItems = (product.transaction_items ?? []) as Array<{
        transactions: { created_at: string; status: string } | null
      }>
      const validTxDates = txItems
        .filter((item) => item.transactions && item.transactions.status !== 'cancelled')
        .map((item) => item.transactions!.created_at)
        .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())
      const lastSoldDate = validTxDates[0] ?? null

      return {
        ...product,
        sell_price: Number(product.sell_price),
        nearest_expired: nearestExpired,
        last_sold_date: lastSoldDate,
        stock_batches: undefined,
        transaction_items: undefined,
        category: product.categories,
        categories: undefined,
      }
    })

    return NextResponse.json({
      data: products,
      pagination: {
        page,
        limit,
        total: count ?? 0,
        totalPages: Math.ceil((count ?? 0) / limit),
      },
    })
  } catch (error) {
    console.error('Products GET error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const contentType = request.headers.get('content-type') || ''
    let body: Record<string, unknown> = {}
    let imageUrl: string | null = null

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData()
      const file = formData.get('image') as File | null

      if (file && file.size > 0) {
        const fileExt = file.name.split('.').pop()
        const fileName = `products/${user.id}/${Date.now()}.${fileExt}`
        const arrayBuffer = await file.arrayBuffer()
        const buffer = new Uint8Array(arrayBuffer)

        const { error: uploadError } = await supabase.storage
          .from('product-images')
          .upload(fileName, buffer, {
            contentType: file.type,
            upsert: false,
          })

        if (uploadError) {
          console.error('Product image upload error:', uploadError)
        } else {
          const { data: urlData } = supabase.storage
            .from('product-images')
            .getPublicUrl(fileName)
          imageUrl = urlData.publicUrl
        }
      }

      const rawMinStock = formData.get('min_stock') as string
      const rawSlowMoving = formData.get('slow_moving_days') as string

      body = {
        name: formData.get('name') as string,
        category_id: (formData.get('category_id') as string) || null,
        sell_price: parseFloat(formData.get('sell_price') as string),
        min_stock: rawMinStock ? parseInt(rawMinStock, 10) : 5,
        unit: formData.get('unit') as string,
        slow_moving_days: rawSlowMoving ? parseInt(rawSlowMoving, 10) : 14,
      }
    } else {
      body = await request.json()
    }

    const { data, error } = await supabase
      .from('products')
      .insert({
        name: body.name,
        category_id: body.category_id || null,
        sell_price: body.sell_price,
        min_stock: body.min_stock ?? 5,
        unit: body.unit,
        slow_moving_days: body.slow_moving_days ?? 14,
        stock: 0,
        image_url: imageUrl,
        is_active: true,
        user_id: user.id,
      })
      .select()
      .single()

    if (error) throw error

    return NextResponse.json({ data }, { status: 201 })
  } catch (error) {
    console.error('Products POST error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
