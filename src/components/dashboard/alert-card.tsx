import React from 'react'
import Link from 'next/link'

type AlertVariant = 'red' | 'amber' | 'amber-light' | 'orange' | 'blue'

interface AlertCardProps {
  variant: AlertVariant
  icon: React.ReactNode
  label: string
  count: number
  href?: string
}

const variantStyles: Record<AlertVariant, { bg: string; border: string; text: string; badge: string }> = {
  red: {
    bg: 'bg-red-50',
    border: 'border-red-200',
    text: 'text-red-800',
    badge: 'bg-red-500 text-white',
  },
  amber: {
    bg: 'bg-amber-50',
    border: 'border-amber-200',
    text: 'text-amber-800',
    badge: 'bg-amber-500 text-white',
  },
  'amber-light': {
    bg: 'bg-yellow-50',
    border: 'border-yellow-200',
    text: 'text-yellow-800',
    badge: 'bg-yellow-400 text-yellow-900',
  },
  orange: {
    bg: 'bg-orange-50',
    border: 'border-orange-200',
    text: 'text-orange-800',
    badge: 'bg-orange-500 text-white',
  },
  blue: {
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    text: 'text-blue-800',
    badge: 'bg-blue-500 text-white',
  },
}

export function AlertCard({ variant, icon, label, count, href }: AlertCardProps) {
  const styles = variantStyles[variant]

  const content = (
    <div
      className={[
        'flex items-center gap-3 p-3 rounded-xl border',
        styles.bg,
        styles.border,
        href ? 'cursor-pointer active:scale-[0.98] transition-transform' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span className="flex-shrink-0">{icon}</span>
      <p className={['flex-1 text-sm font-medium', styles.text].join(' ')}>{label}</p>
      <span
        className={[
          'text-xs font-bold px-2 py-0.5 rounded-full min-w-[1.5rem] text-center',
          styles.badge,
        ].join(' ')}
      >
        {count}
      </span>
      {href && <span className={['text-xs opacity-60', styles.text].join(' ')}>›</span>}
    </div>
  )

  if (href) {
    return <Link href={href}>{content}</Link>
  }

  return content
}
