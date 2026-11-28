'use client'

import { useQuery } from '@tanstack/react-query'

export interface DashboardStats {
  todaySales: number
  todayTransactions: number
  expiredCritical: number
  expiredWarning: number
  slowMoving: number
  lowStock: number
  unpaidInvoices: number
}

async function fetchDashboardStats(): Promise<DashboardStats> {
  const res = await fetch('/api/dashboard/stats')
  if (!res.ok) throw new Error('Failed to fetch dashboard stats')
  return res.json()
}

export function useDashboardStats() {
  return useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: fetchDashboardStats,
    staleTime: 1000 * 60 * 5, // 5 minutes
    refetchInterval: 1000 * 60 * 5,
  })
}
