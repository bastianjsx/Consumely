import React from 'react'
import { ProductThumbnail } from './ProductThumbnail.tsx'
import { formatRupiah } from '../../utils/formatters.ts'
import type { AutoReason, AutoShoppingProduct } from '../../types/shopping.ts'

const ALERT_REASON_BADGE_STYLES: Record<AutoReason, string> = {
  'Out of Stock': 'bg-rose-50 text-rose-700 border-rose-200',
  'Low Stock': 'bg-amber-50 text-amber-700 border-amber-200',
  Expired: 'bg-rose-100 text-rose-800 border-rose-300',
  'Expiring Soon': 'bg-orange-50 text-orange-700 border-orange-200',
  '0 Backup': 'bg-slate-100 text-slate-700 border-slate-200',
}

interface RestockAlertRowProps {
  item: AutoShoppingProduct
  price?: number
  priceSubtext?: string
  showCategory?: boolean
  showStashWhenNonZero?: boolean
  isSelected?: boolean
  onClick?: () => void
  leadingSlot?: React.ReactNode
  trailingSlot?: React.ReactNode
  className?: string
}

export const RestockAlertRow: React.FC<RestockAlertRowProps> = ({
  item,
  price,
  priceSubtext,
  showCategory = false,
  showStashWhenNonZero = false,
  isSelected = false,
  onClick,
  leadingSlot,
  trailingSlot,
  className = '',
}) => {
  const { product, reasons, stashCount, daysUntilExpiry, expiryDateStr } = item
  const isExpired = reasons.includes('Expired')
  const isExpiringSoon = reasons.includes('Expiring Soon')
  const displayPrice = price ?? (Number(product.purchasePrice) || 0)

  return (
    <div
      onClick={onClick}
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
        onClick ? 'cursor-pointer' : ''
      } ${isSelected ? 'bg-emerald-50/40' : ''} ${className}`}
    >
      <div className="flex items-center gap-3 min-w-0">
        {leadingSlot}

        <ProductThumbnail
          name={product.name}
          category={product.category}
          imageUrl={product.productImage}
          size="sm"
        />

        <div className="min-w-0">
          {product.brand && (
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block leading-tight">
              {product.brand}
            </span>
          )}
          <div className="flex items-center gap-2">
            <p className="text-xs sm:text-sm font-semibold text-text-primary truncate">
              {product.name}
            </p>
            {showCategory && (
              <span className="text-[10px] text-slate-600 bg-surface/80 px-1.5 py-0.5 rounded">
                {product.category}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 mt-1">
            {reasons.map((reason) => (
              <span
                key={reason}
                className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${ALERT_REASON_BADGE_STYLES[reason]}`}
              >
                {reason === 'Expiring Soon' && daysUntilExpiry !== null
                  ? `Expiring Soon (${daysUntilExpiry}d)`
                  : reason}
              </span>
            ))}
            {showStashWhenNonZero && stashCount > 0 && (
              <span className="rounded-md bg-slate-100 border border-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                {stashCount} in stash
              </span>
            )}
            {(isExpired || isExpiringSoon) && expiryDateStr && (
              <span
                className={`text-[11px] font-medium ${
                  isExpired ? 'text-rose-600' : 'text-orange-600'
                }`}
              >
                • Exp: {expiryDateStr}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
        {trailingSlot}
        <div className="text-right min-w-20">
          <span className="text-xs font-bold text-dark-blue">
            {formatRupiah(displayPrice)}
          </span>
          {priceSubtext && (
            <span className="block text-[10px] text-slate-400">{priceSubtext}</span>
          )}
        </div>
      </div>
    </div>
  )
}
