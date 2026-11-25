import React from 'react'
import type { ProductCondition } from '../../types/product.ts'

export interface ConditionBadgeProps {
  condition: ProductCondition
  className?: string
  minimalHealthy?: boolean
}

export const ConditionBadge: React.FC<ConditionBadgeProps> = ({
  condition,
  className = '',
  minimalHealthy = false,
}) => {
  if (condition === 'Healthy') {
    if (minimalHealthy) {
      return (
        <span
          className={`inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 ${className}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
          <span>Healthy</span>
        </span>
      )
    }
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full border border-emerald-200/70 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 shadow-2xs ${className}`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
        <span>Healthy</span>
      </span>
    )
  }

  if (condition === 'Low Stock') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full border border-orange-200/80 bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-orange-700 shadow-2xs ${className}`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-orange-500" aria-hidden="true" />
        <span>Low Stock</span>
      </span>
    )
  }

  if (condition === 'Critical') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full border border-rose-200/80 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 shadow-2xs ${className}`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden="true" />
        <span>Critical</span>
      </span>
    )
  }

  if (condition === 'Expiring Soon') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full border border-amber-200/80 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 shadow-2xs ${className}`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
        <span>Expiring Soon</span>
      </span>
    )
  }

  if (condition === 'Expired') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800 shadow-2xs ${className}`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-rose-600" aria-hidden="true" />
        <span>Expired</span>
      </span>
    )
  }

  if (condition === 'Out of Stock') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 shadow-2xs ${className}`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-slate-400" aria-hidden="true" />
        <span>Out of Stock</span>
      </span>
    )
  }

  return null
}

export default ConditionBadge
