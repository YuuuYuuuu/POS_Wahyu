import React from 'react'

interface StatCardProps {
  icon: React.ReactNode
  label: string
  value: string | number
  trend?: {
    direction: 'up' | 'down'
    percent: number
  }
  className?: string
}

export function StatCard({ icon, label, value, trend, className }: StatCardProps) {
  return (
    <div
      className={[
        'bg-white rounded-2xl p-4 border border-[#E5E5E0] flex flex-col gap-2 shadow-sm',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex items-center justify-between">
        <div className="text-2xl">{icon}</div>
        {trend && (
          <div
            className={[
              'flex items-center gap-0.5 text-xs font-medium px-2 py-0.5 rounded-full',
              trend.direction === 'up'
                ? 'bg-green-50 text-green-600'
                : 'bg-red-50 text-red-600',
            ].join(' ')}
          >
            {trend.direction === 'up' ? '↑' : '↓'} {trend.percent}%
          </div>
        )}
      </div>
      <div>
        <p className="text-xs text-[#6B7280] font-medium">{label}</p>
        <p className="text-xl font-bold text-[#1A1A1A] mt-0.5">{value}</p>
      </div>
    </div>
  )
}
