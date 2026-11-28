'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { Pencil, Trash2, Package, Calendar, Loader2 } from 'lucide-react'
import { PageHeader } from '@/components/layout/page-header'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { ExpiredBadge } from '@/components/ui/expired-badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  useProduct,
  useUpdateProduct,
  useDeleteProduct,
  type StockBatch,
} from '@/hooks/use-products'
import { useToast } from '@/hooks/use-toast'
import { formatCurrency, formatDate } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'

const UNIT_OPTIONS = [
  'pcs',
  'bungkus',
  'kg',
  'gram',
  'lusin',
  'box',
  'botol',
  'liter',
] as const

interface Category {
  id: string
  name: string
}

function BatchStatusBadge({ batch }: { batch: StockBatch }) {
  if (batch.status === 'expired') {
    return <Badge variant="destructive">Expired</Badge>
  }
  if (batch.status === 'depleted' || batch.remaining_qty <= 0) {
    return <Badge variant="secondary">Habis</Badge>
  }
  return <Badge variant="success">Aktif</Badge>
}

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const { toast } = useToast()

  const productId = params.id
  const { data, isLoading, error } = useProduct(productId)
  const updateProduct = useUpdateProduct()
  const deleteProduct = useDeleteProduct()

  const product = data?.data

  // Edit modal state
  const [showEditModal, setShowEditModal] = useState(false)
  const [categories, setCategories] = useState<Category[]>([])
  const [editName, setEditName] = useState('')
  const [editCategoryId, setEditCategoryId] = useState('')
  const [editSellPrice, setEditSellPrice] = useState('')
  const [editMinStock, setEditMinStock] = useState('5')
  const [editUnit, setEditUnit] = useState('pcs')
  const [editSlowMovingDays, setEditSlowMovingDays] = useState('14')

  // Delete confirmation modal state
  const [showDeleteModal, setShowDeleteModal] = useState(false)

  useEffect(() => {
    async function loadCategories() {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return
      const { data: cats } = await supabase
        .from('categories')
        .select('id, name')
        .eq('user_id', user.id)
        .order('name')
      if (cats) setCategories(cats)
    }
    loadCategories()
  }, [])

  const openEditModal = () => {
    if (!product) return
    setEditName(product.name)
    setEditCategoryId(product.category_id || '')
    setEditSellPrice(String(product.sell_price))
    setEditMinStock(String(product.min_stock))
    setEditUnit(product.unit)
    setEditSlowMovingDays(String(product.slow_moving_days))
    setShowEditModal(true)
  }

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editName.trim() || !editSellPrice) return

    try {
      await updateProduct.mutateAsync({
        id: productId,
        input: {
          name: editName.trim(),
          category_id: editCategoryId || null,
          sell_price: Number(editSellPrice),
          min_stock: Number(editMinStock) || 0,
          unit: editUnit,
          slow_moving_days: Number(editSlowMovingDays) || 14,
        },
      })
      toast({ title: 'Produk berhasil diperbarui', variant: 'success' })
      setShowEditModal(false)
    } catch (err) {
      toast({
        title: 'Gagal memperbarui produk',
        description: err instanceof Error ? err.message : 'Terjadi kesalahan',
        variant: 'destructive',
      })
    }
  }

  const handleDelete = async () => {
    try {
      await deleteProduct.mutateAsync(productId)
      toast({ title: 'Produk dinonaktifkan', variant: 'success' })
      router.push('/dashboard/products')
    } catch (err) {
      toast({
        title: 'Gagal menonaktifkan produk',
        description: err instanceof Error ? err.message : 'Terjadi kesalahan',
        variant: 'destructive',
      })
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FAFAF9] pt-14 pb-24">
        <PageHeader title="Detail Produk" showBack />
        <div className="p-4 space-y-4">
          <div className="h-48 bg-gray-100 rounded-2xl animate-pulse" />
          <div className="h-32 bg-gray-100 rounded-2xl animate-pulse" />
        </div>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="min-h-screen bg-[#FAFAF9] pt-14 pb-24">
        <PageHeader title="Detail Produk" showBack />
        <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
          <Package className="w-10 h-10 text-gray-300 mb-2" />
          <p className="font-semibold text-[#1A1A1A]">Produk tidak ditemukan</p>
          <Button
            variant="outline"
            className="mt-4"
            onClick={() => router.push('/dashboard/products')}
          >
            Kembali ke Daftar Produk
          </Button>
        </div>
      </div>
    )
  }

  const batches = product.stock_batches ?? []

  return (
    <div className="min-h-screen bg-[#FAFAF9] pt-14 pb-24">
      <PageHeader
        title="Detail Produk"
        showBack
        action={
          <Button
            size="sm"
            variant="outline"
            onClick={openEditModal}
            className="h-8 px-2.5 text-xs"
          >
            <Pencil className="w-3.5 h-3.5 mr-1" /> Edit
          </Button>
        }
      />

      <div className="px-4 py-4 space-y-4">
        {/* Product Summary Card */}
        <div className="bg-white rounded-2xl border border-[#E5E5E0] overflow-hidden shadow-sm">
          <div className="relative w-full h-48 bg-gray-100 flex items-center justify-center">
            {product.image_url ? (
              <Image
                src={product.image_url}
                alt={product.name}
                fill
                className="object-cover"
              />
            ) : (
              <Package className="w-12 h-12 text-gray-300" />
            )}
          </div>

          <div className="p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-[#1A1A1A]">{product.name}</h2>
                <p className="text-xs text-[#6B7280]">
                  {product.category?.name || 'Tanpa Kategori'}
                </p>
              </div>
              <p className="text-lg font-bold text-[#16A34A]">
                {formatCurrency(product.sell_price)}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#E5E5E0] text-center">
              <div className="bg-[#FAFAF9] rounded-xl p-2.5">
                <p className="text-[11px] text-[#6B7280]">Stok Saat Ini</p>
                <p className="text-sm font-bold text-[#1A1A1A] mt-0.5">
                  {product.stock} {product.unit}
                </p>
              </div>
              <div className="bg-[#FAFAF9] rounded-xl p-2.5">
                <p className="text-[11px] text-[#6B7280]">Stok Min.</p>
                <p className="text-sm font-bold text-[#1A1A1A] mt-0.5">
                  {product.min_stock} {product.unit}
                </p>
              </div>
              <div className="bg-[#FAFAF9] rounded-xl p-2.5">
                <p className="text-[11px] text-[#6B7280]">Slow Moving</p>
                <p className="text-sm font-bold text-[#1A1A1A] mt-0.5">
                  {product.slow_moving_days} hari
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Batch Stok Aktif */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#1A1A1A] flex items-center gap-1.5">
              <Package className="w-4 h-4 text-[#16A34A]" />
              Batch Stok Aktif ({batches.length})
            </h3>
            <Link
              href="/dashboard/stock/new"
              className="text-xs font-semibold text-[#16A34A] hover:underline"
            >
              + Tambah Stok
            </Link>
          </div>

          {batches.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E5E5E0] p-6 text-center text-sm text-[#6B7280]">
              Belum ada batch stok aktif
            </div>
          ) : (
            <div className="space-y-2">
              {batches.map((batch) => (
                <div
                  key={batch.id}
                  className="bg-white rounded-2xl border border-[#E5E5E0] p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <BatchStatusBadge batch={batch} />
                      {batch.expired_date && (
                        <ExpiredBadge expiredDate={batch.expired_date} />
                      )}
                    </div>
                    <p className="text-sm font-bold text-[#1A1A1A]">
                      Sisa: {batch.remaining_qty} / {batch.quantity} {product.unit}
                    </p>
                  </div>

                  <div className="flex items-center justify-between text-xs text-[#6B7280]">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      Exp:{' '}
                      {batch.expired_date
                        ? formatDate(batch.expired_date)
                        : 'Tidak ada'}
                    </span>
                    <span>Harga beli: {formatCurrency(batch.buy_price)}</span>
                  </div>

                  {batch.batch_note && (
                    <p className="text-xs text-[#6B7280] bg-[#FAFAF9] rounded-lg px-2.5 py-1.5">
                      Catatan: {batch.batch_note}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Actions */}
        <div className="pt-2 flex gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={openEditModal}
            className="flex-1 h-11 rounded-xl font-semibold"
          >
            <Pencil className="w-4 h-4 mr-2" />
            Edit Produk
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => setShowDeleteModal(true)}
            className="flex-1 h-11 rounded-xl font-semibold"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Nonaktifkan
          </Button>
        </div>
      </div>

      {/* Edit Modal */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="max-w-[380px] rounded-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Produk</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-3 py-1">
            <div>
              <Label htmlFor="edit-name">Nama Produk</Label>
              <Input
                id="edit-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="edit-category">Kategori</Label>
              <select
                id="edit-category"
                value={editCategoryId}
                onChange={(e) => setEditCategoryId(e.target.value)}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-[#E5E5E0] bg-white text-sm"
              >
                <option value="">-- Tanpa Kategori --</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="edit-price">Harga Jual (Rp)</Label>
              <Input
                id="edit-price"
                type="number"
                inputMode="numeric"
                value={editSellPrice}
                onChange={(e) => setEditSellPrice(e.target.value)}
                required
                className="mt-1"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label htmlFor="edit-unit">Satuan</Label>
                <select
                  id="edit-unit"
                  value={editUnit}
                  onChange={(e) => setEditUnit(e.target.value)}
                  className="mt-1 w-full h-10 px-3 rounded-lg border border-[#E5E5E0] bg-white text-sm"
                >
                  {UNIT_OPTIONS.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="edit-min-stock">Stok Minimum</Label>
                <Input
                  id="edit-min-stock"
                  type="number"
                  inputMode="numeric"
                  value={editMinStock}
                  onChange={(e) => setEditMinStock(e.target.value)}
                  className="mt-1"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="edit-slow">Hari Slow Moving</Label>
              <Input
                id="edit-slow"
                type="number"
                inputMode="numeric"
                value={editSlowMovingDays}
                onChange={(e) => setEditSlowMovingDays(e.target.value)}
                className="mt-1"
              />
            </div>

            <DialogFooter className="flex-row gap-2 justify-end pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowEditModal(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={updateProduct.isPending}
                className="bg-[#16A34A] hover:bg-green-700"
              >
                {updateProduct.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  'Simpan Perubahan'
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Nonaktifkan Confirmation Dialog */}
      <Dialog open={showDeleteModal} onOpenChange={setShowDeleteModal}>
        <DialogContent className="max-w-[360px] rounded-2xl">
          <DialogHeader>
            <DialogTitle>Nonaktifkan Produk?</DialogTitle>
            <DialogDescription>
              Produk <strong>{product.name}</strong> akan disembunyikan dari daftar produk
              dan kasir, namun riwayat transaksinya tetap tersimpan.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-row gap-2 justify-end pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowDeleteModal(false)}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDelete}
              disabled={deleteProduct.isPending}
            >
              {deleteProduct.isPending ? 'Memproses...' : 'Ya, Nonaktifkan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
