"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Home, Package, Plus, FileText, BarChart2 } from "lucide-react"
import { cn } from "@/lib/utils"

const navItems = [
  {
    label: "Beranda",
    href: "/dashboard",
    icon: Home,
    exact: true,
  },
  {
    label: "Produk",
    href: "/dashboard/products",
    icon: Package,
    exact: false,
  },
  {
    label: "Transaksi",
    href: "/dashboard/transactions/new",
    icon: Plus,
    isCenter: true,
    exact: false,
  },
  {
    label: "Invoice",
    href: "/dashboard/invoices",
    icon: FileText,
    exact: false,
  },
  {
    label: "Laporan",
    href: "/dashboard/reports",
    icon: BarChart2,
    exact: false,
  },
]

export function BottomNav() {
  const pathname = usePathname()

  const isActive = (href: string, exact: boolean) => {
    if (exact) return pathname === href
    return pathname.startsWith(href)
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#E5E5E0] pb-safe">
      <div className="flex items-center justify-around h-16 px-2 max-w-lg mx-auto">
        {navItems.map((item) => {
          const active = isActive(item.href, item.exact)
          const Icon = item.icon

          if (item.isCenter) {
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex flex-col items-center justify-center -mt-6"
              >
                <span className="flex items-center justify-center w-14 h-14 rounded-full bg-green-600 text-white shadow-lg shadow-green-200 active:scale-95 transition-transform">
                  <Icon className="w-6 h-6" />
                </span>
                <span className="text-[10px] mt-1 text-green-600 font-medium">
                  {item.label}
                </span>
              </Link>
            )
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 flex-1 py-2 transition-colors",
                active ? "text-green-600" : "text-[#737373]"
              )}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
