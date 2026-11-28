import { ReactNode } from 'react'
import { BottomNav } from '@/components/layout/bottom-nav'

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#FAFAF9]">
      <main className="pb-20 max-w-lg mx-auto min-h-screen">{children}</main>
      <BottomNav />
    </div>
  )
}
