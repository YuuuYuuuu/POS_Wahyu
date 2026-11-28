import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { prisma } from '@/lib/prisma'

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
    const period = searchParams.get('period') || 'today' // today | 7days | month

    const now = new Date()
    let startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate())

    if (period === '7days') {
      startDate = new Date(now)
      startDate.setDate(startDate.getDate() - 6)
      startDate.setHours(0, 0, 0, 0)
    } else if (period === 'month') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1)
    }

    const [transactions, batches, products] = await Promise.all([
      prisma.transaction.findMany({
        where: {
          user_id: user.id,
          created_at: { gte: startDate },
          status: { not: 'cancelled' },
        },
        include: {
          items: {
            include: {
              batch: true,
            },
          },
        },
        orderBy: { created_at: 'desc' },
      }),
      prisma.stockBatch.findMany({
        where: {
          user_id: user.id,
          remaining_qty: { gt: 0 },
        },
        include: {
          product: true,
        },
        orderBy: { expired_date: 'asc' },
      }),
      prisma.product.findMany({
        where: {
          user_id: user.id,
          is_active: true,
        },
        include: {
          transaction_items: {
            orderBy: { transaction: { created_at: 'desc' } },
            take: 1,
            include: { transaction: true },
          },
        },
      }),
    ])

    let totalSales = 0
    let totalCost = 0
    let totalUnpaid = 0
    const productSalesMap = new Map<string, { name: string; qty: number; revenue: number }>()

    for (const tx of transactions) {
      const total = Number(tx.total_amount)
      const paid = Number(tx.paid_amount)
      totalSales += total
      if (tx.status === 'pending' || tx.status === 'partial') {
        totalUnpaid += Math.max(0, total - paid)
      }

      for (const item of tx.items) {
        const buyPrice = item.batch ? Number(item.batch.buy_price) : 0
        totalCost += buyPrice * item.quantity

        const productKey = item.product_id ?? item.product_name
        const existing = productSalesMap.get(productKey) || {
          name: item.product_name,
          qty: 0,
          revenue: 0,
        }
        existing.qty += item.quantity
        existing.revenue += Number(item.subtotal)
        productSalesMap.set(productKey, existing)
      }
    }

    const topProducts = Array.from(productSalesMap.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5)

    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const in14Days = new Date(todayStart)
    in14Days.setDate(in14Days.getDate() + 14)

    const expiringBatches = batches.filter((b) => b.expired_date && new Date(b.expired_date) <= in14Days)

    const slowMovingProducts = products
      .filter((p) => {
        const lastSold = p.transaction_items[0]?.transaction?.created_at
        if (!lastSold) return p.stock > 0
        const diffDays = Math.floor(
          (now.getTime() - new Date(lastSold).getTime()) / (1000 * 60 * 60 * 24)
        )
        return diffDays >= p.slow_moving_days && p.stock > 0
      })
      .map((p) => ({
        id: p.id,
        name: p.name,
        stock: p.stock,
        unit: p.unit,
        last_sold_date: p.transaction_items[0]?.transaction?.created_at || null,
      }))

    return NextResponse.json({
      data: {
        summary: {
          totalSales,
          grossProfit: totalSales - totalCost,
          transactionCount: transactions.length,
          totalUnpaid,
        },
        topProducts,
        expiringBatches: expiringBatches.map((b) => ({
          id: b.id,
          product_name: b.product.name,
          remaining_qty: b.remaining_qty,
          unit: b.product.unit,
          expired_date: b.expired_date,
          estimated_loss: Number(b.buy_price) * b.remaining_qty,
        })),
        slowMovingProducts,
      },
    })
  } catch (error) {
    console.error('GET /api/reports error:', error)
    return NextResponse.json(
      { error: 'Gagal memuat laporan' },
      { status: 500 }
    )
  }
}
