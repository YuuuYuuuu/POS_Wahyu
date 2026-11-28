'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Store, Bell, User, LogOut, Upload, Save, Smartphone } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useSettings } from '@/hooks/use-settings'
import { toast } from '@/hooks/use-toast'

export default function SettingsPage() {
  const router = useRouter()
  const { settings, loading, fetchSettings, saveSettings } = useSettings()

  // Section 1: Profil Aplikasi
  const [appName, setAppName] = useState('Ada Aja')
  const [appLogoUrl, setAppLogoUrl] = useState<string | null>(null)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [savingApp, setSavingApp] = useState(false)

  // Section 2: Profil Toko
  const [storeName, setStoreName] = useState('')
  const [storeWhatsapp, setStoreWhatsapp] = useState('')
  const [storeAddress, setStoreAddress] = useState('')
  const [savingStore, setSavingStore] = useState(false)

  // Section 3: Pengaturan Alert
  const [expiredAlertDays, setExpiredAlertDays] = useState('14')
  const [slowMovingDays, setSlowMovingDays] = useState('14')
  const [savingAlerts, setSavingAlerts] = useState(false)

  // Section 4: Akun
  const [userEmail, setUserEmail] = useState('')
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  useEffect(() => {
    fetchSettings()
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }) => {
      if (data.user?.email) setUserEmail(data.user.email)
    })
  }, [fetchSettings])

  useEffect(() => {
    if (Object.keys(settings).length > 0) {
      if (settings.app_name) setAppName(settings.app_name)
      if (settings.app_logo_url) setAppLogoUrl(settings.app_logo_url)
      if (settings.store_name) setStoreName(settings.store_name)
      if (settings.store_whatsapp) setStoreWhatsapp(settings.store_whatsapp)
      if (settings.store_address) setStoreAddress(settings.store_address)
      if (settings.expired_alert_days) setExpiredAlertDays(settings.expired_alert_days)
      if (settings.default_slow_moving_days) setSlowMovingDays(settings.default_slow_moving_days)
    }
  }, [settings])

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploadingLogo(true)
    try {
      const supabase = createClient()
      const ext = file.name.split('.').pop() || 'png'
      const filePath = `logos/app-logo-${Date.now()}.${ext}`

      const { error: uploadError } = await supabase.storage
        .from('images')
        .upload(filePath, file, { upsert: true })

      if (uploadError) throw uploadError

      const { data: publicUrlData } = supabase.storage
        .from('images')
        .getPublicUrl(filePath)

      setAppLogoUrl(publicUrlData.publicUrl)
      toast({ variant: 'success', title: 'Logo diunggah', description: 'Klik Simpan Perubahan untuk menyimpan' })
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Gagal upload logo',
        description: err instanceof Error ? err.message : 'Pastikan bucket storage "images" tersedia',
      })
    } finally {
      setUploadingLogo(false)
    }
  }

  const handleSaveApp = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingApp(true)
    try {
      await saveSettings({
        app_name: appName.trim() || 'Ada Aja',
        app_logo_url: appLogoUrl,
      })
      toast({ variant: 'success', title: 'Tersimpan', description: 'Profil aplikasi berhasil diperbarui' })
    } catch (err) {
      toast({ variant: 'destructive', title: 'Gagal', description: err instanceof Error ? err.message : 'Error' })
    } finally {
      setSavingApp(false)
    }
  }

  const handleSaveStore = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingStore(true)
    try {
      await saveSettings({
        store_name: storeName.trim(),
        store_whatsapp: storeWhatsapp.trim(),
        store_address: storeAddress.trim(),
      })
      toast({ variant: 'success', title: 'Tersimpan', description: 'Profil toko berhasil diperbarui' })
    } catch (err) {
      toast({ variant: 'destructive', title: 'Gagal', description: err instanceof Error ? err.message : 'Error' })
    } finally {
      setSavingStore(false)
    }
  }

  const handleSaveAlerts = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingAlerts(true)
    try {
      await saveSettings({
        expired_alert_days: expiredAlertDays || '14',
        default_slow_moving_days: slowMovingDays || '14',
      })
      toast({ variant: 'success', title: 'Tersimpan', description: 'Pengaturan alert berhasil diperbarui' })
    } catch (err) {
      toast({ variant: 'destructive', title: 'Gagal', description: err instanceof Error ? err.message : 'Error' })
    } finally {
      setSavingAlerts(false)
    }
  }

  const handleLogout = async () => {
    setLoggingOut(true)
    try {
      const supabase = createClient()
      await supabase.auth.signOut()
      router.push('/login')
    } catch {
      toast({ variant: 'destructive', title: 'Gagal', description: 'Tidak dapat keluar saat ini' })
      setLoggingOut(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#FAFAF9] pb-24">
      {/* Header */}
      <div className="bg-white border-b border-[#E5E5E0] px-4 py-4 sticky top-0 z-10">
        <h1 className="text-lg font-bold text-[#1A1A1A]">Pengaturan</h1>
        <p className="text-xs text-gray-500 mt-0.5">Konfigurasi aplikasi, toko, alert & akun</p>
      </div>

      <div className="p-4 space-y-4 max-w-lg mx-auto">
        {loading && Object.keys(settings).length === 0 ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-xl border border-[#E5E5E0] p-4 h-32 animate-pulse" />
            ))}
          </div>
        ) : (
          <>
            {/* Section 1: Profil Aplikasi */}
            <form onSubmit={handleSaveApp} className="bg-white rounded-xl border border-[#E5E5E0] p-4 space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-gray-100">
                <Smartphone size={17} className="text-[#16A34A]" />
                <h2 className="text-sm font-bold text-[#1A1A1A]">Profil Aplikasi</h2>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  Nama Aplikasi
                </label>
                <input
                  type="text"
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  placeholder="Ada Aja"
                  className="w-full px-3 py-2.5 rounded-lg border border-[#E5E5E0] text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  Logo Aplikasi
                </label>
                <div className="flex items-center gap-3">
                  {appLogoUrl ? (
                    <img
                      src={appLogoUrl}
                      alt="Logo Aplikasi"
                      className="w-14 h-14 rounded-xl object-cover border border-[#E5E5E0]"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-xl bg-green-50 border border-[#E5E5E0] flex items-center justify-center text-[#16A34A] font-bold text-sm">
                      AA
                    </div>
                  )}
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E5E5E0] text-xs font-semibold text-[#1A1A1A] hover:bg-gray-50">
                    <Upload size={14} />
                    {uploadingLogo ? 'Mengunggah...' : 'Upload Logo'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      disabled={uploadingLogo}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <button
                type="submit"
                disabled={savingApp}
                className="w-full flex items-center justify-center gap-1.5 bg-[#16A34A] hover:bg-green-700 disabled:opacity-60 text-white font-semibold py-2.5 rounded-xl text-xs"
              >
                <Save size={15} />
                {savingApp ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </form>

            {/* Section 2: Profil Toko */}
            <form onSubmit={handleSaveStore} className="bg-white rounded-xl border border-[#E5E5E0] p-4 space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-gray-100">
                <Store size={17} className="text-[#16A34A]" />
                <h2 className="text-sm font-bold text-[#1A1A1A]">Profil Toko</h2>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  Nama Toko / Usaha
                </label>
                <input
                  type="text"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  placeholder="Contoh: Warung Ada Aja"
                  className="w-full px-3 py-2.5 rounded-lg border border-[#E5E5E0] text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  Nomor WhatsApp (untuk share invoice)
                </label>
                <input
                  type="tel"
                  value={storeWhatsapp}
                  onChange={(e) => setStoreWhatsapp(e.target.value)}
                  placeholder="081234567890"
                  className="w-full px-3 py-2.5 rounded-lg border border-[#E5E5E0] text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  Alamat
                </label>
                <textarea
                  rows={2}
                  value={storeAddress}
                  onChange={(e) => setStoreAddress(e.target.value)}
                  placeholder="Jl. Merdeka No. 10..."
                  className="w-full px-3 py-2.5 rounded-lg border border-[#E5E5E0] text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                />
              </div>

              <button
                type="submit"
                disabled={savingStore}
                className="w-full flex items-center justify-center gap-1.5 bg-[#16A34A] hover:bg-green-700 disabled:opacity-60 text-white font-semibold py-2.5 rounded-xl text-xs"
              >
                <Save size={15} />
                {savingStore ? 'Menyimpan...' : 'Simpan'}
              </button>
            </form>

            {/* Section 3: Pengaturan Alert */}
            <form onSubmit={handleSaveAlerts} className="bg-white rounded-xl border border-[#E5E5E0] p-4 space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-gray-100">
                <Bell size={17} className="text-[#D97706]" />
                <h2 className="text-sm font-bold text-[#1A1A1A]">Pengaturan Alert</h2>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  Tampilkan peringatan expired mulai X hari sebelum
                </label>
                <input
                  type="number"
                  min="1"
                  max="90"
                  value={expiredAlertDays}
                  onChange={(e) => setExpiredAlertDays(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-[#E5E5E0] text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                />
                <div className="mt-2 bg-gray-50 rounded-lg p-2.5 text-[11px] text-gray-600 space-y-1">
                  <p>• <span className="font-semibold text-[#DC2626]">Kritis:</span> ≤ 3 hari (fixed)</p>
                  <p>• <span className="font-semibold text-[#D97706]">Waspada:</span> ≤ 7 hari (fixed)</p>
                  <p>• <span className="font-semibold text-orange-600">Perhatian:</span> ≤ 14 hari (fixed)</p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  Default Hari Slow Moving
                </label>
                <input
                  type="number"
                  min="1"
                  max="180"
                  value={slowMovingDays}
                  onChange={(e) => setSlowMovingDays(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-[#E5E5E0] text-sm focus:outline-none focus:ring-2 focus:ring-[#16A34A]"
                />
                <p className="text-[11px] text-gray-400 mt-1">Bisa di-override per produk</p>
              </div>

              <button
                type="submit"
                disabled={savingAlerts}
                className="w-full flex items-center justify-center gap-1.5 bg-[#16A34A] hover:bg-green-700 disabled:opacity-60 text-white font-semibold py-2.5 rounded-xl text-xs"
              >
                <Save size={15} />
                {savingAlerts ? 'Menyimpan...' : 'Simpan'}
              </button>
            </form>

            {/* Section 4: Akun */}
            <div className="bg-white rounded-xl border border-[#E5E5E0] p-4 space-y-4">
              <div className="flex items-center gap-2 pb-2 border-b border-gray-100">
                <User size={17} className="text-gray-600" />
                <h2 className="text-sm font-bold text-[#1A1A1A]">Akun</h2>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  Email User
                </label>
                <input
                  type="email"
                  readOnly
                  value={userEmail}
                  className="w-full px-3 py-2.5 rounded-lg border border-[#E5E5E0] bg-gray-50 text-gray-500 text-sm"
                />
              </div>

              <button
                type="button"
                onClick={() => setLogoutDialogOpen(true)}
                className="w-full flex items-center justify-center gap-2 bg-[#DC2626] hover:bg-red-700 text-white font-semibold py-3 rounded-xl text-sm transition-colors"
              >
                <LogOut size={16} />
                Keluar / Logout
              </button>
            </div>
          </>
        )}
      </div>

      {/* Logout Confirmation Dialog */}
      {logoutDialogOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-2xl p-5 space-y-4">
            <h3 className="text-base font-bold text-[#1A1A1A]">Keluar dari Aplikasi?</h3>
            <p className="text-xs text-gray-600">
              Anda perlu login kembali untuk mengakses dashboard POS Ada Aja.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setLogoutDialogOpen(false)}
                className="flex-1 py-2.5 rounded-xl border border-[#E5E5E0] text-xs font-semibold text-gray-700"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleLogout}
                className="flex-1 py-2.5 rounded-xl bg-[#DC2626] text-white text-xs font-semibold disabled:opacity-60"
              >
                {loggingOut ? 'Keluar...' : 'Ya, Keluar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
