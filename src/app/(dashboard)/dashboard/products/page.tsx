'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Search, Package } from 'lucide-react'
import { useProducts } from '@/hooks/use-products'
import { formatCurrency } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { ExpiredBadge } from '@/components/ui/expired-badge'
import { SlowMovingBadge } from '@/components/ui/slow-moving-badge'

function LowStockBadge({ stock, minStock }: { stock: number; minStock: number }) {
  if (stock > minStock) return null
  return (
    <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold bg-orange-50 text-orange-700">
      Stok tipis
    </span>
  )
}

function ProductSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-[#E5E5E0] p-4 flex gap-3 animate-pulse">
      <div className="w-16 h-16 rounded-xl bg-gray-100 flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-4 bg-gray-100 rounded w-3/4" />
        <div className="h-3 bg-gray-100 rounded w-1/2" />
        <div className="h-4 bg-gray-100 rounded w-1/3" />
      </div>
    </div>
  )
}

interface CategoryItem {
  id: string
  name: string
}

export default function ProductsPage() {
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('')
  const [categories, setCategories] = useState<CategoryItem[]>([])
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    async function loadCategories() {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return
      const { data } = await supabase
        .from('categories')
        .select('id, name')
        .eq('user_id', user.id)
        .order('name')
      if (data) setCategories(data)
    }
    loadCategories()
  }, [])

  const handleSearch = (val: string) => {
    setSearch(val)
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current)
    searchTimerRef.current = setTimeout(() => {
      setDebouncedSearch(val)
    }, 400)
  }

  const { data, isLoading } = useProducts({
    search: debouncedSearch,
    category_id: selectedCategory || undefined,
  })

  const products = data?.data ?? []

  return (
    <div className="min-h-screen bg-[#FAFAF9]">
      {/* Header */}
      <div className="bg-white border-b border-[#E5E5E0] px-4 pt-12 pb-3 safe-area-top sticky top-0 z-10">
        <h1 className="text-lg font-bold text-[#1A1A1A] mb-3">Produk</h1>

        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            type="search"
            placeholder="Cari nama produk..."
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-[#FAFAF9] border border-[#E5E5E0] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]/30 focus:border-[#16A34A]"
          />
        </div>
      </div>

      {/* Category Filter */}
      <div className="bg-white border-b border-[#E5E5E0] px-4 py-2">
        <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
          <button
            onClick={() => setSelectedCategory('')}
            className={[
              'flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors',
              !selectedCategory
                ? 'bg-[#16A34A] text-white'
                : 'bg-[#FAFAF9] border border-[#E5E5E0] text-[#6B7280]',
            ].join(' ')}
          >
            Semua
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() =>
                setSelectedCategory(selectedCategory === cat.id ? '' : cat.id)
              }
              className={[
                'flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors',
                selectedCategory === cat.id
                  ? 'bg-[#16A34A] text-white'
                  : 'bg-[#FAFAF9] border border-[#E5E5E0] text-[#6B7280]',
              ].join(' ')}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Product List */}
      <div className="px-4 py-4 space-y-3 pb-24">
        {isLoading ? (
          [...Array(5)].map((_, i) => <ProductSkeleton key={i} />)
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Package className="w-12 h-12 text-gray-300" />
            <p className="text-[#1A1A1A] font-semibold">Belum ada produk</p>
            <p className="text-sm text-[#6B7280] text-center">
              {debouncedSearch || selectedCategory
                ? 'Tidak ada produk yang sesuai filter'
                : 'Tambah produk pertama kamu'}
            </p>
            {!debouncedSearch && !selectedCategory && (
              <Link
                href="/dashboard/products/new"
                className="mt-2 px-5 py-2.5 bg-[#16A34A] text-white rounded-xl font-semibold text-sm"
              >
                + Tambah Produk
              </Link>
            )}
          </div>
        ) : (
          products.map((product) => (
            <Link
              key={product.id}
              href={`/dashboard/products/${product.id}`}
              className="block bg-white rounded-2xl border border-[#E5E5E0] p-4 active:scale-[0.98] transition-transform shadow-sm"
            >
              <div className="flex gap-3">
                {/* Image */}
                <div className="w-16 h-16 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0 flex items-center justify-center">
                  {product.image_url ? (
                    <Image
                      src={product.image_url}
                      alt={product.name}
                      width={64}
                      height={64}
                      className="object-cover w-full h-full"
                    />
                  ) : (
                    <Package className="w-6 h-6 text-gray-400" />
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1A1A1A] truncate">
                        {product.name}
                      </p>
                      {product.category && (
                        <p className="text-xs text-[#6B7280]">{product.category.name}</p>
                      )}
                    </div>
                    <p className="text-sm font-bold text-[#16A34A] flex-shrink-0">
                      {formatCurrency(product.sell_price)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-2">
                    <p className="text-xs text-[#6B7280]">
                      Stok:{' '}
                      <span className="font-semibold text-[#1A1A1A]">
                        {product.stock} {product.unit}
                      </span>
                    </p>
                  </div>

                  {/* Badges */}
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {product.nearest_expired && (
                      <ExpiredBadge expiredDate={product.nearest_expired} />
                    )}
                    <LowStockBadge stock={product.stock} minStock={product.min_stock} />
                    <SlowMovingBadge
                      lastSoldDate={product.last_sold_date}
                      slowMovingDays={product.slow_moving_days}
                    />
                  </div>
                </div>
              </div>
            </Link>
          ))
        )}
      </div>

      {/* FAB */}
      <Link
        href="/dashboard/products/new"
        className="fixed bottom-24 right-4 w-14 h-14 bg-[#16A34A] text-white rounded-full flex items-center justify-center shadow-lg text-2xl font-light active:scale-95 transition-transform z-20"
        aria-label="Tambah produk"
      >
        +
      </Link>
    </div>
  )
}
