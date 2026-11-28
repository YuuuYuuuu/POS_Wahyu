import * as React from "react"
import { differenceInDays, startOfDay } from "date-fns"

interface SlowMovingBadgeProps {
  lastSoldDate: Date | string | null
  slowMovingDays: number
}

export function SlowMovingBadge({ lastSoldDate, slowMovingDays }: SlowMovingBadgeProps) {
  const shouldShow = React.useMemo(() => {
    if (lastSoldDate === null) return true
    const lastDate = typeof lastSoldDate === "string" ? new Date(lastSoldDate) : lastSoldDate
    const today = startOfDay(new Date())
    const daysSince = differenceInDays(today, startOfDay(lastDate))
    return daysSince >= slowMovingDays
  }, [lastSoldDate, slowMovingDays])

  if (!shouldShow) return null

  return (
    <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold bg-amber-50 text-amber-600">
      Kurang Laku
    </span>
  )
}
