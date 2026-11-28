'use client'

import { useState, useCallback } from 'react'
import { toast } from '@/hooks/use-toast'

type SettingsMap = Record<string, string | null>

export function useSettings() {
  const [loading, setLoading] = useState(false)
  const [settings, setSettings] = useState<SettingsMap>({})

  const fetchSettings = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/settings')
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'Gagal memuat pengaturan')
      setSettings(json.data ?? {})
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: err instanceof Error ? err.message : 'Gagal memuat pengaturan',
      })
    } finally {
      setLoading(false)
    }
  }, [])

  const saveSettings = useCallback(async (data: SettingsMap) => {
    const res = await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ settings: data }),
    })
    const json = await res.json()
    if (!res.ok) throw new Error(json.error ?? 'Gagal menyimpan pengaturan')
    setSettings((prev) => ({ ...prev, ...data }))
    return json
  }, [])

  const saveSetting = useCallback(async (key: string, value: string | null) => {
    const res = await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, value }),
    })
    const json = await res.json()
    if (!res.ok) throw new Error(json.error ?? 'Gagal menyimpan pengaturan')
    setSettings((prev) => ({ ...prev, [key]: value }))
    return json
  }, [])

  return {
    loading,
    settings,
    fetchSettings,
    saveSettings,
    saveSetting,
  }
}
