import { BottomNav } from "./bottom-nav"

interface DashboardLayoutProps {
  children: React.ReactNode
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  return (
    <div className="min-h-screen bg-[#FAFAF9]">
      <main className="pb-20 pt-14">
        {children}
      </main>
      <BottomNav />
    </div>
  )
}
