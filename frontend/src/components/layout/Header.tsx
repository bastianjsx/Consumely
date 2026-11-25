import React, { useState, useMemo } from 'react'
import { Plus } from 'lucide-react'
import { getProductConditions } from '../../services/productStorage.ts'
import { useProductsQuery } from '../../hooks/useProductsQuery.ts'

export interface HeaderProps {
  title?: string
  subtitle?: string | null
  date?: Date
  statusSummary?: string
  onAddProduct?: () => void
  className?: string
}

export const Header: React.FC<HeaderProps> = ({
  title,
  subtitle,
  date,
  statusSummary,
  onAddProduct,
  className = '',
}) => {
  const [activeDate] = useState<Date>(() => date || new Date())
  const { data } = useProductsQuery()

  const atRiskCount = useMemo(() => {
    const prods = data?.products ?? []
    return prods.filter((p) => !getProductConditions(p).includes('Healthy')).length
  }, [data?.products])

  const formattedDate = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(date || activeDate)

  const activeTitle = title || 'Dashboard'
  const defaultSummary = atRiskCount === 0
    ? 'All items well-stocked'
    : `${atRiskCount} ${atRiskCount === 1 ? 'item needs attention' : 'items need attention today'}`
  const activeSummary = statusSummary || defaultSummary

  return (
    <header
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-1 ${className}`}
      aria-label="Dashboard Header"
    >
      <div className="space-y-1">
        <h1 className="text-[28px] sm:text-[30px] font-bold tracking-tight text-text-primary leading-tight">
          {activeTitle}
        </h1>
        {subtitle !== undefined ? (
          subtitle ? (
            <p className="text-xs text-slate-600 mt-0.5">
              {subtitle}
            </p>
          ) : null
        ) : (
          <div className="flex flex-wrap items-center gap-2.5 text-[13px] font-medium text-slate-600">
            <span>{formattedDate}</span>
            <span
              className={`inline-flex items-center gap-1.5 font-medium ${
                atRiskCount > 0 ? 'text-amber-800' : 'text-emerald-800'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  atRiskCount > 0 ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                aria-hidden="true"
              />
              {activeSummary}
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-3 self-start sm:self-auto">
        {onAddProduct && (
          <button
            type="button"
            onClick={onAddProduct}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4.5 py-2.5 text-sm font-semibold text-white shadow-[0_2px_8px_rgba(82,125,170,0.25)] transition-all duration-150 hover:bg-dark-blue active:scale-[0.98] focus:outline-hidden focus:ring-2 focus:ring-primary/40 cursor-pointer select-none"
            aria-label="Add Product"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
            <span>Add Product</span>
          </button>
        )}
      </div>
    </header>
  )
}

export default Header
