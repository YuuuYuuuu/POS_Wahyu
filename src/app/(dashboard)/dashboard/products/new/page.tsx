'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Camera, Plus, Loader2 } from 'lucide-react'
import { PageHeader } from '@/components/layout/page-header'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { useCreateProduct } from '@/hooks/use-products'
import { useToast } from '@/hooks/use-toast'
import { createClient } from '@/lib/supabase/client'
import { formatCurrency } from '@/lib/utils'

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

const productSchema = z.object({
  name: z.string().min(1, 'Nama produk wajib diisi').max(100, 'Maksimal 100 karakter'),
  category_id: z.string().min(1, 'Kategori wajib dipilih'),
  sell_price: z.coerce
    .number({ invalid_type_error: 'Harga jual harus berupa angka' })
    .min(1, 'Harga jual harus lebih dari 0'),
  min_stock: z.coerce
    .number({ invalid_type_error: 'Stok minimum harus berupa angka' })
    .min(0, 'Stok minimum tidak boleh negatif')
    .default(5),
  unit: z.enum(UNIT_OPTIONS, {
    errorMap: () => ({ message: 'Satuan wajib dipilih' }),
  }),
  slow_moving_days: z.coerce
    .number({ invalid_type_error: 'Hari slow moving harus berupa angka' })
    .min(1, 'Minimal 1 hari')
    .default(14),
})

type ProductFormValues = z.infer<typeof productSchema>

interface Category {
  id: string
  name: string
}

export default function NewProductPage() {
  const router = useRouter()
  const { toast } = useToast()
  const createProduct = useCreateProduct()

  const [categories, setCategories] = useState<Category[]>([])
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)

  // Modal tambah kategori baru
  const [showNewCategoryModal, setShowNewCategoryModal] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState('')
  const [creatingCategory, setCreatingCategory] = useState(false)

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: '',
      category_id: '',
      sell_price: undefined,
      min_stock: 5,
      unit: 'pcs',
      slow_moving_days: 14,
    },
  })

  const sellPriceValue = watch('sell_price')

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

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImageFile(file)
    const reader = new FileReader()
    reader.onloadend = () => {
      setImagePreview(reader.result as string)
    }
    reader.readAsDataURL(file)
  }

  const handleCreateCategory = async () => {
    const trimmed = newCategoryName.trim()
    if (!trimmed) return

    setCreatingCategory(true)
    try {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) throw new Error('Unauthorized')

      const { data, error } = await supabase
        .from('categories')
        .insert({ name: trimmed, user_id: user.id })
        .select('id, name')
        .single()

      if (error) throw error

      setCategories((prev) =>
        [...prev, data].sort((a, b) => a.name.localeCompare(b.name))
      )
      setValue('category_id', data.id, { shouldValidate: true })
      setNewCategoryName('')
      setShowNewCategoryModal(false)
      toast({ title: 'Kategori berhasil ditambahkan', variant: 'success' })
    } catch {
      toast({
        title: 'Gagal menambah kategori',
        description: 'Silakan coba lagi',
        variant: 'destructive',
      })
    } finally {
      setCreatingCategory(false)
    }
  }

  const onSubmit = async (values: ProductFormValues) => {
    try {
      await createProduct.mutateAsync({
        name: values.name,
        category_id: values.category_id,
        sell_price: values.sell_price,
        min_stock: values.min_stock,
        unit: values.unit,
        slow_moving_days: values.slow_moving_days,
        image: imageFile,
      })

      toast({ title: 'Produk berhasil disimpan', variant: 'success' })
      router.push('/dashboard/products')
    } catch (err) {
      toast({
        title: 'Gagal menyimpan produk',
        description: err instanceof Error ? err.message : 'Terjadi kesalahan',
        variant: 'destructive',
      })
    }
  }

  return (
    <div className="min-h-screen bg-[#FAFAF9] pt-14 pb-24">
      <PageHeader title="Tambah Produk" showBack />

      <form onSubmit={handleSubmit(onSubmit)} className="px-4 py-4 space-y-4">
        {/* Foto Produk */}
        <div className="bg-white rounded-2xl border border-[#E5E5E0] p-4">
          <Label className="block mb-2 text-sm font-medium text-[#1A1A1A]">
            Foto Produk
          </Label>
          <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-[#E5E5E0] rounded-xl cursor-pointer bg-[#FAFAF9] hover:bg-gray-50 transition-colors overflow-hidden relative">
            {imagePreview ? (
              <Image
                src={imagePreview}
                alt="Preview"
                fill
                className="object-cover"
              />
            ) : (
              <div className="flex flex-col items-center gap-1.5 text-[#6B7280]">
                <Camera className="w-8 h-8" />
                <span className="text-xs font-medium">Tap untuk pilih foto</span>
              </div>
            )}
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="hidden"
            />
          </label>
          {imagePreview && (
            <button
              type="button"
              onClick={() => {
                setImageFile(null)
                setImagePreview(null)
              }}
              className="mt-2 text-xs text-red-600 font-medium"
            >
              Hapus foto
            </button>
          )}
        </div>

        {/* Form Fields */}
        <div className="bg-white rounded-2xl border border-[#E5E5E0] p-4 space-y-4">
          {/* Nama Produk */}
          <div>
            <Label htmlFor="name" className="text-sm font-medium text-[#1A1A1A]">
              Nama Produk <span className="text-red-500">*</span>
            </Label>
            <Input
              id="name"
              placeholder="Contoh: Keripik Pisang Coklat"
              className="mt-1.5"
              {...register('name')}
            />
            {errors.name && (
              <p className="text-xs text-red-600 mt-1">{errors.name.message}</p>
            )}
          </div>

          {/* Kategori */}
          <div>
            <div className="flex items-center justify-between">
              <Label htmlFor="category_id" className="text-sm font-medium text-[#1A1A1A]">
                Kategori <span className="text-red-500">*</span>
              </Label>
              <button
                type="button"
                onClick={() => setShowNewCategoryModal(true)}
                className="text-xs font-semibold text-[#16A34A] flex items-center gap-0.5"
              >
                <Plus className="w-3.5 h-3.5" /> Tambah Kategori Baru
              </button>
            </div>
            <select
              id="category_id"
              {...register('category_id')}
              className="mt-1.5 w-full h-10 px-3 rounded-lg border border-[#E5E5E0] bg-white text-sm text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-green-600"
            >
              <option value="">-- Pilih Kategori --</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
            {errors.category_id && (
              <p className="text-xs text-red-600 mt-1">{errors.category_id.message}</p>
            )}
          </div>

          {/* Harga Jual */}
          <div>
            <Label htmlFor="sell_price" className="text-sm font-medium text-[#1A1A1A]">
              Harga Jual (Rp) <span className="text-red-500">*</span>
            </Label>
            <Input
              id="sell_price"
              type="number"
              inputMode="numeric"
              placeholder="15000"
              className="mt-1.5"
              {...register('sell_price')}
            />
            {sellPriceValue > 0 && !Number.isNaN(Number(sellPriceValue)) && (
              <p className="text-xs text-[#16A34A] font-medium mt-1">
                {formatCurrency(Number(sellPriceValue))}
              </p>
            )}
            {errors.sell_price && (
              <p className="text-xs text-red-600 mt-1">{errors.sell_price.message}</p>
            )}
          </div>

          {/* Satuan & Stok Minimum */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="unit" className="text-sm font-medium text-[#1A1A1A]">
                Satuan <span className="text-red-500">*</span>
              </Label>
              <select
                id="unit"
                {...register('unit')}
                className="mt-1.5 w-full h-10 px-3 rounded-lg border border-[#E5E5E0] bg-white text-sm text-[#1A1A1A] focus:outline-none focus:ring-2 focus:ring-green-600"
              >
                {UNIT_OPTIONS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
              {errors.unit && (
                <p className="text-xs text-red-600 mt-1">{errors.unit.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor="min_stock" className="text-sm font-medium text-[#1A1A1A]">
                Stok Minimum
              </Label>
              <Input
                id="min_stock"
                type="number"
                inputMode="numeric"
                className="mt-1.5"
                {...register('min_stock')}
              />
              {errors.min_stock && (
                <p className="text-xs text-red-600 mt-1">{errors.min_stock.message}</p>
              )}
            </div>
          </div>

          {/* Hari Slow Moving */}
          <div>
            <Label htmlFor="slow_moving_days" className="text-sm font-medium text-[#1A1A1A]">
              Hari Slow Moving
            </Label>
            <Input
              id="slow_moving_days"
              type="number"
              inputMode="numeric"
              className="mt-1.5"
              {...register('slow_moving_days')}
            />
            <p className="text-xs text-[#6B7280] mt-1">
              Produk dianggap kurang laku jika tidak terjual dalam X hari
            </p>
            {errors.slow_moving_days && (
              <p className="text-xs text-red-600 mt-1">
                {errors.slow_moving_days.message}
              </p>
            )}
          </div>
        </div>

        {/* Submit */}
        <Button
          type="submit"
          disabled={isSubmitting || createProduct.isPending}
          className="w-full h-12 rounded-xl text-base font-semibold bg-[#16A34A] hover:bg-green-700"
        >
          {isSubmitting || createProduct.isPending ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Menyimpan...
            </>
          ) : (
            'Simpan Produk'
          )}
        </Button>
      </form>

      {/* Modal Tambah Kategori Baru */}
      <Dialog open={showNewCategoryModal} onOpenChange={setShowNewCategoryModal}>
        <DialogContent className="max-w-[360px] rounded-2xl">
          <DialogHeader>
            <DialogTitle>Tambah Kategori Baru</DialogTitle>
          </DialogHeader>
          <div className="py-2">
            <Label htmlFor="new-cat-name">Nama Kategori</Label>
            <Input
              id="new-cat-name"
              placeholder="Contoh: Makanan Ringan"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              className="mt-1.5"
              autoFocus
            />
          </div>
          <DialogFooter className="flex-row gap-2 justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowNewCategoryModal(false)}
            >
              Batal
            </Button>
            <Button
              type="button"
              onClick={handleCreateCategory}
              disabled={!newCategoryName.trim() || creatingCategory}
              className="bg-[#16A34A] hover:bg-green-700"
            >
              {creatingCategory ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
