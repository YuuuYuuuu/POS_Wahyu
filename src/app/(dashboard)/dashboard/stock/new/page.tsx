'use client'

import { useEffect, useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Search, Check, ChevronDown, Save } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { formatCurrency } from '@/lib/utils'
import { useStock } from '@/hooks/use-stock'
import { toast } from '@/hooks/use-toast'
import type { Product } from '@/types'

export default function NewStockPage() {
  const router = useRouter()
  const { createBatch } = useStock()

  const [products, setProducts] = useState<Product[]>([])
  const [loadingProducts, setLoadingProducts] = useState(true)
  const [productSearch, setProductSearch] = useState('')
  const [dropdownOpen, setDropdownOpen] = useState(false)

  const [selectedProductId, setSelectedProductId] = useState('')
  const [quantity, setQuantity] = useState('')
  const [buyPrice, setBuyPrice] = useState('')
  const [expiredDate, setExpiredDate] = useState('')
  const [receivedDate, setReceivedDate] = useState(() => new Date().toISOString().split('T')[0])
  const [batchNote, setBatchNote] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    async function loadProducts() {
      setLoadingProducts(true)
      try {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return

        const { data } = await supabase
          .from('products')
          .select('*')
          .eq('user_id', user.id)
          .eq('is_active', true)
          .order('name', { ascending: true })

        setProducts((data as Product[]) ?? [])
      } finally {
        setLoadingProducts(false)
      }
    }
    loadProducts()
  }, [])

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase()
    if (!q) return products
    return products.filter((p) => p.name.toLowerCase().includes(q))
  }, [products, productSearch])

  const selectedProduct = useMemo(
    () => products.find((p) => p.id === selectedProductId) ?? null,
    [products, selectedProductId]
  )

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!selectedProductId) {
      toast({ variant: 'destructive', title: 'Validasi', description: 'Pilih produk terlebih dahulu' })
      return
    }
    const qtyNum = Number(quantity)
    const priceNum = Number(buyPrice)
    if (!qtyNum || qtyNum <= 0) {
      toast({ variant: 'destructive', title: 'Validasi', description: 'Jumlah masuk harus lebih dari 0' })
      return
    }
    if (isNaN(priceNum) || priceNum < 0 || buyPrice === '') {
      toast({ variant: 'destructive', title: 'Validasi', description: 'Harga beli wajib diisi' })
      return
    }
    if (!expiredDate) {
      toast({ variant: 'destructive', title: 'Validasi', description: 'Tanggal expired wajib diisi' })
      return
    }

    setSubmitting(true)
    try {
      await createBatch({
        product_id: selectedProductId,
        quantity: qtyNum,
        buy_price: priceNum,
        expired_date: expiredDate,
        received_date: receivedDate || new Date().toISOString().split('T')[0],
        batch_note: batchNote.trim() || undefined,
      })

      toast({
        variant: 'success',
        title: 'Berhasil',
        description: `Barang masuk "${selectedProduct?.name}" (+${qtyNum} ${selectedProduct?.unit ?? 'pcs'}) berhasil disimpan`,
      })
      router.push('/dashboard/stock')
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Gagal menyimpan',
        description: err instanceof Error ? err.message : 'Terjadi kesalahan',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#FAFAF9] pb-24">
      {/* Header */}
      <div className="bg-white border-b border-[#E5E5E0] px-4 py-3.5 sticky top-0 z-20 flex items-center gap-3">
        <Link
          href="/dashboard/stock"
          className="p-1.5 -ml-1.5 rounded-lg text-gray-600 hover:bg-gray-100"
          aria-label="Kembali"
        >
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="text-base font-bold text-[#1A1A1A]">Tambah Barang Masuk</h1>
          <p className="text-xs text-gray-500">Catat batch stok baru & tanggal kadaluarsa</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-4 space-y-4 max-w-lg mx-auto">
        {/* Searchable Product Select */}
        <div className="bg-white rounded-xl border border-[#E5E5E0] p-4 space-y-2">
          <label className="block text-sm font-semibold text-[#1A1A1A]">
            Pilih Produk <span className="text-[#DC2626]">*</span>
          </label>

          <div className="relative">
            <button
              type="button"
              onClick={() => setDropdownOpen((o) => !o)}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg border border-[#E5E5E0] bg-white text-left text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
            >
              <span className={selectedProduct ? 'text-[#1A1A1A] font-medium' : 'text-gray-400'}>
                {loadingProducts
                  ? 'Memuat produk...'
                  : selectedProduct
                    ? `${selectedProduct.name} (Stok: ${selectedProduct.stock} ${selectedProduct.unit})`
                    : 'Cari dan pilih produk...'}
              </span>
              <ChevronDown size={16} className="text-gray-400 shrink-0" />
            </button>

            {dropdownOpen && (
              <div className="absolute left-0 right-0 mt-1.5 bg-white border border-[#E5E5E0] rounded-xl shadow-lg z-30 overflow-hidden">
                <div className="p-2 border-b border-[#E5E5E0] flex items-center gap-2 bg-gray-50">
                  <Search size={15} className="text-gray-400 shrink-0" />
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Ketik nama produk..."
                    autoFocus
                    className="w-full bg-transparent text-sm focus:outline-none text-[#1A1A1A]"
                  />
                </div>
                <div className="max-h-56 overflow-y-auto divide-y divide-gray-100">
                  {filteredProducts.length === 0 ? (
                    <div className="p-4 text-center text-xs text-gray-500">
                      Produk tidak ditemukan
                    </div>
                  ) : (
                    filteredProducts.map((product) => (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => {
                          setSelectedProductId(product.id)
                          setDropdownOpen(false)
                          setProductSearch('')
                        }}
                        className="w-full px-3 py-2.5 text-left flex items-center justify-between hover:bg-green-50 transition-colors"
                      >
                        <div>
                          <p className="text-sm font-medium text-[#1A1A1A]">{product.name}</p>
                          <p className="text-xs text-gray-500">
                            Stok saat ini: {product.stock} {product.unit} • Jual: {formatCurrency(product.sell_price)}
                          </p>
                        </div>
                        {selectedProductId === product.id && (
                          <Check size={16} className="text-[#16A34A] shrink-0" />
                        )}
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Quantity & Buy Price */}
        <div className="bg-white rounded-xl border border-[#E5E5E0] p-4 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-[#1A1A1A] mb-1.5">
              Jumlah Masuk <span className="text-[#DC2626]">*</span>
            </label>
            <div className="relative">
              <input
                type="number"
                min="1"
                step="1"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="Contoh: 24"
                className="w-full px-3 py-2.5 rounded-lg border border-[#E5E5E0] text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
              />
              {selectedProduct && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                  {selectedProduct.unit}
                </span>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#1A1A1A] mb-1.5">
              Harga Beli (per {selectedProduct?.unit ?? 'unit'}) <span className="text-[#DC2626]">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">Rp</span>
              <input
                type="number"
                min="0"
                step="100"
                required
                value={buyPrice}
                onChange={(e) => setBuyPrice(e.target.value)}
                placeholder="10000"
                className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#E5E5E0] text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
              />
            </div>
            <div className="flex items-center justify-between mt-1">
              <p className="text-xs text-gray-500">Harga beli batch ini</p>
              {buyPrice && Number(buyPrice) > 0 && (
                <p className="text-xs font-medium text-[#16A34A]">
                  {formatCurrency(Number(buyPrice))}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Dates */}
        <div className="bg-white rounded-xl border border-[#E5E5E0] p-4 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-[#1A1A1A] mb-1.5">
              Tanggal Expired <span className="text-[#DC2626]">*</span>
            </label>
            <input
              type="date"
              required
              value={expiredDate}
              onChange={(e) => setExpiredDate(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-[#E5E5E0] text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
            />
            <p className="text-xs text-red-600 mt-1">Wajib diisi untuk monitoring kadaluarsa (FIFO)</p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#1A1A1A] mb-1.5">
              Tanggal Terima
            </label>
            <input
              type="date"
              value={receivedDate}
              onChange={(e) => setReceivedDate(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-[#E5E5E0] text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
            />
          </div>
        </div>

        {/* Note */}
        <div className="bg-white rounded-xl border border-[#E5E5E0] p-4">
          <label className="block text-sm font-semibold text-[#1A1A1A] mb-1.5">
            Catatan
          </label>
          <textarea
            rows={3}
            value={batchNote}
            onChange={(e) => setBatchNote(e.target.value)}
            placeholder="Contoh: Supplier Pak Ahmad, No. DO: 12345"
            className="w-full px-3 py-2.5 rounded-lg border border-[#E5E5E0] text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
          />
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={submitting}
          className="w-full flex items-center justify-center gap-2 bg-[#16A34A] hover:bg-green-700 disabled:opacity-60 text-white font-semibold py-3.5 px-4 rounded-xl shadow-sm transition-colors text-sm"
        >
          <Save size={18} />
          {submitting ? 'Menyimpan...' : 'Simpan Barang Masuk'}
        </button>
      </form>
    </div>
  )
}
