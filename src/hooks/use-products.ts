'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

// ─── Types ───────────────────────────────────────────────────────────────────

export interface Product {
  id: string
  name: string
  category_id: string | null
  sell_price: number
  stock: number
  min_stock: number
  unit: string
  image_url: string | null
  is_active: boolean
  slow_moving_days: number
  nearest_expired: string | null
  last_sold_date: string | null
  category?: { id: string; name: string } | null
  user_id: string
  created_at: string
  updated_at: string
}

export interface StockBatch {
  id: string
  product_id: string
  quantity: number
  remaining_qty: number
  buy_price: number
  expired_date: string | null
  received_date: string
  batch_note: string | null
  status: 'active' | 'expired' | 'depleted'
  created_at: string
}

export interface ProductDetail extends Product {
  stock_batches: StockBatch[]
}

export interface ProductFilters {
  search?: string
  category_id?: string
  page?: number
  limit?: number
}

export interface ProductsResponse {
  data: Product[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface CreateProductInput {
  name: string
  category_id?: string | null
  sell_price: number
  min_stock?: number
  unit: string
  slow_moving_days?: number
  image?: File | null
}

export interface UpdateProductInput extends Partial<CreateProductInput> {
  image_url?: string | null
}

// ─── Fetchers ─────────────────────────────────────────────────────────────────

async function fetchProducts(filters: ProductFilters = {}): Promise<ProductsResponse> {
  const params = new URLSearchParams()
  if (filters.search) params.set('search', filters.search)
  if (filters.category_id) params.set('category_id', filters.category_id)
  if (filters.page) params.set('page', String(filters.page))
  if (filters.limit) params.set('limit', String(filters.limit))

  const res = await fetch(`/api/products?${params.toString()}`)
  if (!res.ok) throw new Error('Failed to fetch products')
  return res.json()
}

async function fetchProduct(id: string): Promise<{ data: ProductDetail }> {
  const res = await fetch(`/api/products/${id}`)
  if (!res.ok) throw new Error('Failed to fetch product')
  return res.json()
}

async function createProduct(input: CreateProductInput): Promise<{ data: Product }> {
  const formData = new FormData()
  formData.append('name', input.name)
  if (input.category_id) formData.append('category_id', input.category_id)
  formData.append('sell_price', String(input.sell_price))
  formData.append('min_stock', String(input.min_stock ?? 5))
  formData.append('unit', input.unit)
  formData.append('slow_moving_days', String(input.slow_moving_days ?? 14))
  if (input.image) formData.append('image', input.image)

  const res = await fetch('/api/products', {
    method: 'POST',
    body: formData,
  })
  if (!res.ok) {
    const err = await res.json()
    throw new Error(err.error || 'Failed to create product')
  }
  return res.json()
}

async function updateProduct({
  id,
  input,
}: {
  id: string
  input: UpdateProductInput
}): Promise<{ data: Product }> {
  const res = await fetch(`/api/products/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  if (!res.ok) {
    const err = await res.json()
    throw new Error(err.error || 'Failed to update product')
  }
  return res.json()
}

async function deleteProduct(id: string): Promise<{ success: boolean }> {
  const res = await fetch(`/api/products/${id}`, { method: 'DELETE' })
  if (!res.ok) {
    const err = await res.json()
    throw new Error(err.error || 'Failed to delete product')
  }
  return res.json()
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

export function useProducts(filters: ProductFilters = {}) {
  return useQuery({
    queryKey: ['products', filters],
    queryFn: () => fetchProducts(filters),
    staleTime: 1000 * 60 * 2,
  })
}

export function useProduct(id: string) {
  return useQuery({
    queryKey: ['product', id],
    queryFn: () => fetchProduct(id),
    enabled: !!id,
  })
}

export function useCreateProduct() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
    },
  })
}

export function useUpdateProduct() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateProduct,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      queryClient.invalidateQueries({ queryKey: ['product', variables.id] })
    },
  })
}

export function useDeleteProduct() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
    },
  })
}
