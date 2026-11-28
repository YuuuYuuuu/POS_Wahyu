'use client'

import { useEffect, useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { Search, ShoppingCart, Plus, Minus, Trash2, X, CheckCircle2, Package } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useCartStore } from '@/store/cart'
import { formatCurrency } from '@/lib/utils'
import { ExpiredBadge } from '@/components/ui/expired-badge'
import { toast } from '@/hooks/use-toast'
import type { Product, PaymentMethod } from '@/types'

interface ProductWithNearestExpiry extends Product {
  nearest_expired_date?: string | null
}

export default function NewTransactionPOSPage() {
  const router = useRouter()
  const { items, addItem, updateQuantity, removeItem, clearCart, getTotal, getItemCount } = useCartStore()

  const [products, setProducts] = useState<ProductWithNearestExpiry[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  // Bottom sheet cart
  const [cartOpen, setCartOpen] = useState(false)
  const [customerName, setCustomerName] = useState('')
  const [isCredit, setIsCredit] = useState(false)
  const [dueDate, setDueDate] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash')
  const [cashInput, setCashInput] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    async function loadProducts() {
      setLoading(true)
      try {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return

        const { data: prods } = await supabase
          .from('products')
          .select('*')
          .eq('user_id', user.id)
          .eq('is_active', true)
          .gt('stock', 0)
          .order('name', { ascending: true })

        const { data: batches } = await supabase
          .from('stock_batches')
          .select('product_id, expired_date')
          .eq('user_id', user.id)
          .eq('status', 'active')
          .gt('remaining_qty', 0)
          .order('expired_date', { ascending: true })

        const nearestMap = new Map<string, string>()
        for (const b of batches ?? []) {
          if (b.expired_date && !nearestMap.has(b.product_id)) {
            nearestMap.set(b.product_id, b.expired_date)
          }
        }

        const enriched = ((prods as Product[]) ?? []).map((p) => ({
          ...p,
          nearest_expired_date: nearestMap.get(p.id) ?? null,
        }))

        setProducts(enriched)
      } finally {
        setLoading(false)
      }
    }
    loadProducts()
  }, [])

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return products
    return products.filter((p) => p.name.toLowerCase().includes(q))
  }, [products, search])

  const totalAmount = getTotal()
  const totalCount = getItemCount()

  const cashNum = Number(cashInput) || 0
  const changeAmount = paymentMethod === 'cash' && !isCredit ? cashNum - totalAmount : 0

  const getCartQty = (productId: string) => {
    return items.find((i) => i.product_id === productId)?.quantity ?? 0
  }

  const handleTapProduct = (product: ProductWithNearestExpiry) => {
    const currentQty = getCartQty(product.id)
    if (currentQty >= product.stock) {
      toast({ variant: 'destructive', title: 'Stok terbatas', description: `Stok ${product.name} hanya ${product.stock}` })
      return
    }
    addItem({
      product_id: product.id,
      product_name: product.name,
      sell_price: product.sell_price,
      batch_id: null,
      unit: product.unit,
      quantity: 1,
    })
  }

  const handleConfirmTransaction = async () => {
    if (items.length === 0) return

    if (!isCredit && paymentMethod === 'cash' && cashNum < totalAmount) {
      toast({
        variant: 'destructive',
        title: 'Pembayaran kurang',
        description: 'Nominal uang tunai kurang dari total belanja',
      })
      return
    }

    if (isCredit && !dueDate) {
      toast({
        variant: 'destructive',
        title: 'Jatuh tempo wajib diisi',
        description: 'Pilih tanggal jatuh tempo untuk transaksi piutang',
      })
      return
    }

    setSubmitting(true)
    try {
      const paidAmount = isCredit ? 0 : totalAmount

      const res = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: customerName.trim() || null,
          items: items.map((i) => ({
            product_id: i.product_id,
            product_name: i.product_name,
            quantity: i.quantity,
            unit_price: i.sell_price,
          })),
          paid_amount: paidAmount,
          payment_method: isCredit ? null : paymentMethod,
          due_date: isCredit ? dueDate : null,
        }),
      })

      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'Gagal memproses transaksi')

      clearCart()
      setCartOpen(false)
      toast({ variant: 'success', title: 'Transaksi Berhasil', description: `Invoice ${json.data.invoice_number} dibuat` })
      router.push(`/dashboard/invoices/${json.data.id}`)
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Gagal',
        description: err instanceof Error ? err.message : 'Terjadi kesalahan',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#FAFAF9] pb-32">
      {/* Header & Live Search */}
      <div className="bg-white border-b border-[#E5E5E0] px-4 py-3.5 sticky top-0 z-10 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-[#1A1A1A]">Kasir (POS)</h1>
            <p className="text-xs text-gray-500">Tap produk untuk tambah ke keranjang</p>
          </div>
          {totalCount > 0 && (
            <button
              onClick={() => setCartOpen(true)}
              className="flex items-center gap-1.5 bg-green-50 text-[#16A34A] px-3 py-1.5 rounded-full text-xs font-bold"
            >
              <ShoppingCart size={14} />
              {totalCount} item
            </button>
          )}
        </div>

        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama produk..."
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#E5E5E0] bg-[#FAFAF9] text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
          />
        </div>
      </div>

      {/* Product Grid */}
      <div className="p-4">
        {loading ? (
          <div className="grid grid-cols-2 gap-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white rounded-xl border border-[#E5E5E0] p-3 h-44 animate-pulse" />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl border border-[#E5E5E0]">
            <Package size={40} className="mx-auto text-gray-300 mb-2" />
            <p className="text-sm font-semibold text-gray-600">Tidak ada produk tersedia</p>
            <p className="text-xs text-gray-400 mt-1">Pastikan produk aktif dan stok &gt; 0</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {filteredProducts.map((product) => {
              const qty = getCartQty(product.id)
              return (
                <div
                  key={product.id}
                  onClick={() => qty === 0 && handleTapProduct(product)}
                  className={`bg-white rounded-xl border p-3 flex flex-col justify-between transition-all ${
                    qty > 0 ? 'border-[#16A34A] ring-1 ring-[#16A34A]' : 'border-[#E5E5E0] cursor-pointer active:scale-[0.98]'
                  }`}
                >
                  <div>
                    <div className="relative mb-2">
                      {product.image_url ? (
                        <img
                          src={product.image_url}
                          alt={product.name}
                          className="w-full h-24 object-cover rounded-lg border border-gray-100"
                        />
                      ) : (
                        <div className="w-full h-24 rounded-lg bg-gray-100 flex items-center justify-center text-gray-400 font-bold text-lg">
                          {product.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      {product.nearest_expired_date && (
                        <div className="mt-1.5">
                          <ExpiredBadge expiredDate={product.nearest_expired_date} />
                        </div>
                      )}
                    </div>
                    <p className="font-semibold text-xs text-[#1A1A1A] line-clamp-2">{product.name}</p>
                    <p className="text-xs font-bold text-[#16A34A] mt-1">
                      {formatCurrency(product.sell_price)}
                    </p>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      Stok: {product.stock} {product.unit}
                    </p>
                  </div>

                  {qty > 0 && (
                    <div
                      className="mt-2.5 flex items-center justify-between bg-green-50 rounded-lg p-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => updateQuantity(product.id, qty - 1, null)}
                        className="w-7 h-7 rounded-md bg-white border border-[#E5E5E0] flex items-center justify-center text-[#1A1A1A]"
                      >
                        <Minus size={13} />
                      </button>
                      <span className="text-xs font-bold text-[#16A34A]">{qty}</span>
                      <button
                        type="button"
                        onClick={() => handleTapProduct(product)}
                        className="w-7 h-7 rounded-md bg-[#16A34A] text-white flex items-center justify-center"
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Floating Cart Bar */}
      {totalCount > 0 && (
        <div className="fixed bottom-20 left-0 right-0 px-4 z-20">
          <button
            type="button"
            onClick={() => {
              setCashInput(String(totalAmount))
              setCartOpen(true)
            }}
            className="w-full max-w-md mx-auto flex items-center justify-between bg-[#16A34A] text-white px-4 py-3.5 rounded-2xl shadow-lg shadow-green-200"
          >
            <div className="flex items-center gap-2.5">
              <div className="bg-white/20 px-2.5 py-1 rounded-lg text-xs font-bold">
                {totalCount} item
              </div>
              <span className="text-sm font-semibold">Lihat Keranjang</span>
            </div>
            <span className="text-sm font-bold">{formatCurrency(totalAmount)}</span>
          </button>
        </div>
      )}

      {/* Bottom Sheet: Keranjang & Checkout */}
      {cartOpen && (
        <div className="fixed inset-0 z-[60] bg-black/50 flex items-end justify-center">
          <div className="bg-white w-full max-w-md rounded-t-2xl max-h-[90vh] flex flex-col">
            {/* Sheet Header */}
            <div className="px-5 py-4 border-b border-[#E5E5E0] flex items-center justify-between shrink-0">
              <h3 className="text-base font-bold text-[#1A1A1A]">Keranjang Belanja</h3>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>

            {/* Sheet Body */}
            <div className="p-5 overflow-y-auto space-y-4 flex-1">
              {/* Items list */}
              <div className="space-y-2.5">
                {items.map((item) => (
                  <div
                    key={item.product_id}
                    className="flex items-center justify-between gap-2 pb-2.5 border-b border-gray-100"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[#1A1A1A] truncate">{item.product_name}</p>
                      <p className="text-xs text-gray-500">
                        {formatCurrency(item.sell_price)} / {item.unit}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.product_id, item.quantity - 1, item.batch_id)}
                        className="w-7 h-7 rounded-lg border border-[#E5E5E0] flex items-center justify-center"
                      >
                        <Minus size={13} />
                      </button>
                      <span className="text-xs font-bold w-5 text-center">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const prod = products.find((p) => p.id === item.product_id)
                          if (prod && item.quantity >= prod.stock) {
                            toast({ variant: 'destructive', title: 'Stok maksimal', description: `Sisa stok ${prod.stock}` })
                            return
                          }
                          updateQuantity(item.product_id, item.quantity + 1, item.batch_id)
                        }}
                        className="w-7 h-7 rounded-lg bg-[#16A34A] text-white flex items-center justify-center"
                      >
                        <Plus size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.product_id, item.batch_id)}
                        className="p-1 text-gray-400 hover:text-[#DC2626]"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Total */}
              <div className="bg-gray-50 rounded-xl p-3 flex items-center justify-between">
                <span className="text-sm font-semibold text-gray-600">Total Harga</span>
                <span className="text-base font-bold text-[#1A1A1A]">{formatCurrency(totalAmount)}</span>
              </div>

              {/* Customer Name */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">
                  Nama Pembeli (Opsional)
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Contoh: Ibu Sari"
                  className="w-full px-3 py-2.5 rounded-lg border border-[#E5E5E0] text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                />
              </div>

              {/* Piutang Switch */}
              <div className="flex items-center justify-between bg-amber-50/70 border border-amber-200 rounded-xl p-3">
                <div>
                  <p className="text-xs font-bold text-[#1A1A1A]">Bayar Nanti (Piutang)</p>
                  <p className="text-[11px] text-gray-500">Catat sebagai tagihan belum lunas</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isCredit}
                  onClick={() => setIsCredit((v) => !v)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    isCredit ? 'bg-[#D97706]' : 'bg-gray-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      isCredit ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Credit Due Date OR Payment Method */}
              {isCredit ? (
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Tanggal Jatuh Tempo <span className="text-[#DC2626]">*</span>
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#E5E5E0] text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                  />
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                      Metode Pembayaran
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {([
                        { value: 'cash', label: 'Cash' },
                        { value: 'transfer', label: 'Transfer' },
                        { value: 'qris', label: 'QRIS' },
                      ] as { value: PaymentMethod; label: string }[]).map((m) => (
                        <button
                          key={m.value}
                          type="button"
                          onClick={() => setPaymentMethod(m.value)}
                          className={`py-2.5 rounded-lg border text-xs font-semibold transition-colors ${
                            paymentMethod === m.value
                              ? 'bg-[#16A34A] text-white border-[#16A34A]'
                              : 'bg-white text-gray-700 border-[#E5E5E0]'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {paymentMethod === 'cash' && (
                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-gray-600">
                        Uang Diterima (Cash)
                      </label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-500">Rp</span>
                        <input
                          type="number"
                          min="0"
                          value={cashInput}
                          onChange={(e) => setCashInput(e.target.value)}
                          className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#E5E5E0] text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                        />
                      </div>
                      <div className="flex justify-between text-xs pt-1">
                        <span className="text-gray-500">Kembalian</span>
                        <span className={`font-bold ${changeAmount < 0 ? 'text-[#DC2626]' : 'text-[#16A34A]'}`}>
                          {changeAmount < 0 ? 'Uang kurang' : formatCurrency(changeAmount)}
                        </span>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Sheet Footer */}
            <div className="p-4 border-t border-[#E5E5E0] shrink-0">
              <button
                type="button"
                disabled={submitting || items.length === 0}
                onClick={handleConfirmTransaction}
                className="w-full flex items-center justify-center gap-2 bg-[#16A34A] hover:bg-green-700 disabled:opacity-60 text-white font-semibold py-3.5 rounded-xl text-sm transition-colors"
              >
                <CheckCircle2 size={18} />
                {submitting ? 'Memproses...' : 'Konfirmasi Transaksi'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
