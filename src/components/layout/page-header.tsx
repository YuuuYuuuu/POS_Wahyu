"use client"

import { useRouter } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { cn } from "@/lib/utils"

interface PageHeaderProps {
  title: string
  showBack?: boolean
  action?: React.ReactNode
  className?: string
}

export function PageHeader({ title, showBack = false, action, className }: PageHeaderProps) {
  const router = useRouter()

  return (
    <header
      className={cn(
        "sticky top-0 z-40 bg-[#FAFAF9] border-b border-[#E5E5E0] h-14 flex items-center px-4 gap-3",
        className
      )}
    >
      {showBack && (
        <button
          onClick={() => router.back()}
          className="flex items-center justify-center w-8 h-8 rounded-lg hover:bg-gray-100 text-[#737373] transition-colors"
          aria-label="Kembali"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
      )}
      <h1 className="flex-1 text-base font-semibold text-[#1A1A1A] truncate">
        {title}
      </h1>
      {action && (
        <div className="flex items-center gap-2 shrink-0">
          {action}
        </div>
      )}
    </header>
  )
}
