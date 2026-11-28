import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, differenceInDays } from 'date-fns'
import { id as localeId } from 'date-fns/locale'

/**
 * Merge Tailwind CSS classes safely
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Format number to Indonesian Rupiah currency
 * @example formatCurrency(1000000) → "Rp 1.000.000"
 */
export function formatCurrency(amount: number | string | null | undefined): string {
  const num = Number(amount ?? 0)
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num)
}

/**
 * Format date to Indonesian locale string
 * @example formatDate(new Date()) → "27 Nov 2026"
 */
export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return '-'
  const d = typeof date === 'string' ? new Date(date) : date
  return format(d, 'd MMM yyyy', { locale: localeId })
}

/**
 * Get number of days until a product batch expires
 * Returns negative number if already expired
 */
export function getDaysUntilExpired(expiredDate: Date | string | null | undefined): number | null {
  if (!expiredDate) return null
  const expired = typeof expiredDate === 'string' ? new Date(expiredDate) : expiredDate
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return differenceInDays(expired, today)
}

export type ExpiredAlertLevel = 'expired' | 'critical' | 'warning' | 'soon' | 'safe'

/**
 * Determine the alert level based on days until expiry
 * - expired  : already expired (days < 0)
 * - critical : expires within 3 days
 * - warning  : expires within 7 days
 * - soon     : expires within 14 days
 * - safe     : more than 14 days remaining
 */
export function getExpiredAlertLevel(daysUntilExpired: number | null): ExpiredAlertLevel {
  if (daysUntilExpired === null) return 'safe'
  if (daysUntilExpired < 0) return 'expired'
  if (daysUntilExpired <= 3) return 'critical'
  if (daysUntilExpired <= 7) return 'warning'
  if (daysUntilExpired <= 14) return 'soon'
  return 'safe'
}

/**
 * Generate a unique invoice number
 * Format: INV-YYYYMMDD-XXX (XXX = 3-digit random suffix)
 * @example generateInvoiceNumber() → "INV-20261127-847"
 */
export function generateInvoiceNumber(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  const suffix = String(Math.floor(Math.random() * 900) + 100)
  return `INV-${year}${month}${day}-${suffix}`
}
