'use client'

import { useState, useCallback } from 'react'
import { toast } from '@/hooks/use-toast'
import type { StockBatch, PaginatedResponse } from '@/types'

interface StockFilters {
  product_id?: string
  status?: string
  expired_before?: string
  page?: number
}

interface AlertsData {
  critical: StockBatch[]
  warning: StockBatch[]
  soon: StockBatch[]
  expired: StockBatch[]
  slowMoving: Array<{
    id: string
    name: string
    unit: string
    image_url: string | null
    stock: number
    slow_moving_days: number
    last_sold_at: string | null
    days_since_sold: number | null
  }>
}

export function useStock() {
  const [loading, setLoading] = useState(false)
  const [batches, setBatches] = useState<StockBatch[]>([])
  const [total, setTotal] = useState(0)
  const [alerts, setAlerts] = useState<AlertsData | null>(null)

  const fetchBatches = useCallback(async (filters: StockFilters = {}) => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (filters.product_id) params.set('product_id', filters.product_id)
      if (filters.status) params.set('status', filters.status)
      if (filters.expired_before) params.set('expired_before', filters.expired_before)
      if (filters.page) params.set('page', String(filters.page))

      const res = await fetch(`/api/stock?${params.toString()}`)
      const json: PaginatedResponse<StockBatch> = await res.json()

      if (!res.ok) throw new Error((json as unknown as { error: string }).error ?? 'Gagal memuat data')

      setBatches(json.data)
      setTotal(json.total)
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: err instanceof Error ? err.message : 'Gagal memuat stok',
      })
    } finally {
      setLoading(false)
    }
  }, [])

  const createBatch = useCallback(async (data: {
    product_id: string
    quantity: number
    buy_price: number
    expired_date: string
    received_date?: string
    batch_note?: string
  }) => {
    const res = await fetch('/api/stock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    const json = await res.json()
    if (!res.ok) throw new Error(json.error ?? 'Gagal menyimpan barang masuk')
    return json.data as StockBatch
  }, [])

  const fetchAlerts = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/stock/alerts')
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'Gagal memuat alerts')
      setAlerts(json)
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: err instanceof Error ? err.message : 'Gagal memuat alerts',
      })
    } finally {
      setLoading(false)
    }
  }, [])

  return {
    loading,
    batches,
    total,
    alerts,
    fetchBatches,
    createBatch,
    fetchAlerts,
  }
}
