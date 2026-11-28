import * as React from "react"
import { differenceInDays, startOfDay } from "date-fns"

interface ExpiredBadgeProps {
  expiredDate: Date | string
}

export function ExpiredBadge({ expiredDate }: ExpiredBadgeProps) {
  const expDate = typeof expiredDate === "string" ? new Date(expiredDate) : expiredDate
  const today = startOfDay(new Date())
  const expDay = startOfDay(expDate)
  const daysLeft = differenceInDays(expDay, today)

  if (daysLeft < 0) {
    // Already expired
    return (
      <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold bg-gray-100 text-gray-500">
        EXPIRED
      </span>
    )
  }

  if (daysLeft <= 3) {
    return (
      <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold bg-red-50 text-red-700">
        Exp: {daysLeft} hari
      </span>
    )
  }

  if (daysLeft <= 7) {
    return (
      <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold bg-amber-50 text-amber-700">
        Exp: {daysLeft} hari
      </span>
    )
  }

  if (daysLeft <= 14) {
    return (
      <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold bg-orange-50 text-orange-700">
        Exp: {daysLeft} hari
      </span>
    )
  }

  // > 14 days — don't show anything
  return null
}
