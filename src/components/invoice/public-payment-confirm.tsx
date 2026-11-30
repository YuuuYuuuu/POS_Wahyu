'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Upload, CheckCircle2, Loader2, X } from 'lucide-react'
import { toast } from '@/hooks/use-toast'
import { formatCurrency } from '@/lib/utils'

interface PublicPaymentConfirmProps {
  invoiceId: string
  remainingAmount: number
}

export function PublicPaymentConfirm({
  invoiceId,
  remainingAmount,
}: PublicPaymentConfirmProps) {
  const router = useRouter()
  const [paymentMethod, setPaymentMethod] = useState<'transfer' | 'qris' | 'cash'>('transfer')
  const [proofFile, setProofFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      toast({
        variant: 'destructive',
        title: 'File tidak valid',
        description: 'Pilih file gambar (JPG, PNG, WEBP)',
      })
      return
    }
    setProofFile(file)
    const reader = new FileReader()
    reader.onload = () => setPreviewUrl(reader.result as string)
    reader.readAsDataURL(file)
  }

  const clearFile = () => {
    setProofFile(null)
    setPreviewUrl(null)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!proofFile) {
      toast({
        variant: 'destructive',
        title: 'Bukti belum dipilih',
        description: 'Silakan unggah foto bukti pelunasan terlebih dahulu',
      })
      return
    }

    setSubmitting(true)
    try {
      const formData = new FormData()
      formData.append('proof', proofFile)
      formData.append('payment_method', paymentMethod)
      if (notes.trim()) formData.append('notes', notes.trim())

      const res = await fetch(`/api/public/invoices/${invoiceId}/confirm`, {
        method: 'POST',
        body: formData,
      })
      const json = await res.json()
      if (!res.ok) {
        throw new Error(json.error || 'Gagal mengirim konfirmasi pembayaran')
      }

      toast({
        variant: 'success',
        title: 'Pembayaran Dikonfirmasi',
        description: 'Invoice telah otomatis ditandai lunas',
      })
      router.refresh()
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
    <div className="bg-white rounded-xl border border-[#E5E5E0] p-4 space-y-4">
      <div>
        <h2 className="text-sm font-bold text-[#1A1A1A]">Konfirmasi Pembayaran</h2>
        <p className="text-xs text-gray-500 mt-0.5">
          Kirim bukti pelunasan sebesar{' '}
          <span className="font-semibold text-[#1A1A1A]">
            {formatCurrency(remainingAmount)}
          </span>{' '}
          untuk menandai invoice ini lunas.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">
            Metode Pembayaran
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { value: 'transfer', label: 'Transfer' },
                { value: 'qris', label: 'QRIS' },
                { value: 'cash', label: 'Cash' },
              ] as const
            ).map((m) => (
              <button
                key={m.value}
                type="button"
                onClick={() => setPaymentMethod(m.value)}
                className={`py-2 rounded-lg border text-xs font-semibold transition-colors ${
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

        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1.5">
            Bukti Pelunasan <span className="text-[#DC2626]">*</span>
          </label>
          {previewUrl ? (
            <div className="relative rounded-xl overflow-hidden border border-[#E5E5E0] bg-gray-50">
              <img
                src={previewUrl}
                alt="Preview bukti pelunasan"
                className="w-full max-h-56 object-contain"
              />
              <button
                type="button"
                onClick={clearFile}
                className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 text-white hover:bg-black/80"
                aria-label="Hapus bukti"
              >
                <X size={14} />
              </button>
            </div>
          ) : (
            <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-[#E5E5E0] rounded-xl cursor-pointer bg-[#FAFAF9] hover:bg-gray-50 transition-colors">
              <Upload size={22} className="text-gray-400 mb-1.5" />
              <span className="text-xs font-medium text-gray-600">
                Tap untuk unggah bukti transfer / pembayaran
              </span>
              <span className="text-[11px] text-gray-400 mt-0.5">
                JPG, PNG, WEBP (maks. 5MB)
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
              />
            </label>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">
            Catatan (Opsional)
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Contoh: Transfer BCA a.n. Budi"
            className="w-full px-3 py-2.5 rounded-lg border border-[#E5E5E0] text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
          />
        </div>

        <button
          type="submit"
          disabled={submitting || !proofFile}
          className="w-full flex items-center justify-center gap-2 bg-[#16A34A] hover:bg-green-700 disabled:opacity-60 text-white font-semibold py-3 rounded-xl text-sm transition-colors"
        >
          {submitting ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Mengirim...
            </>
          ) : (
            <>
              <CheckCircle2 size={16} />
              Konfirmasi Pembayaran
            </>
          )}
        </button>
      </form>
    </div>
  )
}
