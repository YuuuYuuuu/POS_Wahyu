import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Ada Aja — Login",
}

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-[#FAFAF9] flex items-center justify-center">
      {children}
    </div>
  )
}
