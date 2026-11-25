import React, { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ShieldCheck, Plus, Archive, AlertTriangle } from 'lucide-react'
import { ProductThumbnail } from '../common/ProductThumbnail.tsx'
import type { Product } from '../../types/product.ts'
import {
  getProductDepletion,
  getStockStatus,
  getProductConditions,
  isProductExpired,
  isProductExpiringSoon,
} from '../../services/productStorage.ts'
import { parseAnyDate } from '../../utils/dateUtils.ts'
import { differenceInCalendarDays } from 'date-fns'

interface PurchaseAdviceProps {
  products: Product[]
  isLoading?: boolean
  onRestock?: (product: Product) => Promise<void> | void
  onUnbox?: (product: Product) => Promise<void> | void
}

interface AttentionItem {
  id: string
  name: string
  brand?: string
  category: Product['category']
  priority: number
  type: 'expired' | 'needs_restock' | 'ready_to_unbox' | 'expiring_soon' | 'needs_checkin'
  badgeText: string
  badgeColor: string
  stashCount: number
  originalProduct: Product
}

export const PurchaseAdvice: React.FC<PurchaseAdviceProps> = ({
  products,
  onRestock,
  onUnbox,
}) => {
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [currentTime] = useState<number>(() => Date.now())

  const itemsNeedingAttention: AttentionItem[] = useMemo(() => {
    const list: AttentionItem[] = []
    const nowMs = currentTime

    products.forEach((p) => {
      const depletion = getProductDepletion(p, nowMs)
      const expired = isProductExpired(p, nowMs)
      const expiringSoon = isProductExpiringSoon(p, nowMs)

      const stockStatus = getStockStatus(p)
      const isOut = p.quantity <= 0 || stockStatus === 'Out of Stock'
      const isLow = stockStatus === 'Low Stock'

      if (expired) {
        const expDate = parseAnyDate(p.expirationDate)
        const daysPast = expDate ? Math.max(1, differenceInCalendarDays(new Date(nowMs), expDate)) : 1
        list.push({
          id: p.id,
          name: p.name,
          brand: p.brand,
          category: p.category,
          priority: 1,
          type: 'expired',
          badgeText: `Expired (${daysPast}d ago)`,
          badgeColor: 'text-rose-700 bg-rose-50 border-rose-200/80',
          stashCount: depletion.stashCount,
          originalProduct: p,
        })
      } else if (isOut || (isLow && depletion.stashCount === 0)) {
        list.push({
          id: p.id,
          name: p.name,
          brand: p.brand,
          category: p.category,
          priority: 2,
          type: 'needs_restock',
          badgeText: isOut ? 'Out of stock' : `${depletion.daysLeft}d left · 0 backup`,
          badgeColor: 'text-rose-700 bg-rose-50 border-rose-200/80',
          stashCount: 0,
          originalProduct: p,
        })
      } else if (isLow && depletion.stashCount > 0) {
        list.push({
          id: p.id,
          name: p.name,
          brand: p.brand,
          category: p.category,
          priority: 3,
          type: 'ready_to_unbox',
          badgeText: `${depletion.daysLeft}d left · Stash ready`,
          badgeColor: 'text-emerald-700 bg-emerald-50 border-emerald-200/80',
          stashCount: depletion.stashCount,
          originalProduct: p,
        })
      } else if (expiringSoon) {
        const expDate = parseAnyDate(p.expirationDate)
        const daysTo = expDate ? Math.max(0, differenceInCalendarDays(expDate, new Date(nowMs))) : 0
        list.push({
          id: p.id,
          name: p.name,
          brand: p.brand,
          category: p.category,
          priority: 4,
          type: 'expiring_soon',
          badgeText: `Exp. in ${daysTo}d`,
          badgeColor: 'text-amber-700 bg-amber-50 border-amber-200/80',
          stashCount: depletion.stashCount,
          originalProduct: p,
        })
      } else if (depletion.isAdaptive) {
        list.push({
          id: p.id,
          name: p.name,
          brand: p.brand,
          category: p.category,
          priority: 5,
          type: 'needs_checkin',
          badgeText: 'Needs Check-in (Adaptive)',
          badgeColor: 'text-indigo-700 bg-indigo-50 border-indigo-200/80',
          stashCount: depletion.stashCount,
          originalProduct: p,
        })
      }
    })

    return list.sort((a, b) => a.priority - b.priority)
  }, [products, currentTime])

  const healthyCount = products.filter((p) =>
    getProductConditions(p, currentTime).includes('Healthy')
  ).length
  const lowCount = products.filter((p) => {
    const c = getProductConditions(p, currentTime)
    return c.includes('Low Stock') || c.includes('Critical')
  }).length
  const atRiskCount = products.filter((p) => {
    const c = getProductConditions(p, currentTime)
    return c.includes('Expired') || c.includes('Out of Stock') || c.includes('Expiring Soon')
  }).length

  const healthPercent =
    products.length > 0 ? Math.round((healthyCount / products.length) * 100) : 100

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-border-subtle bg-white p-5 shadow-[0_2px_12px_rgba(38,61,89,0.03)]">
      <div className="flex items-center justify-between pb-3 border-b border-border-subtle/70">
        <div className="flex items-center gap-2">
          <h3 className="text-[15px] font-semibold text-text-primary">
            Stock Health
          </h3>
          <ShieldCheck
            className={`h-4 w-4 ${
              healthPercent >= 80
                ? 'text-emerald-600'
                : healthPercent >= 50
                  ? 'text-amber-500'
                  : 'text-rose-500'
            }`}
            aria-hidden="true"
          />
        </div>

        <div
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold border ${
            healthPercent >= 80
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200/60'
              : healthPercent >= 50
                ? 'bg-amber-50 text-amber-700 border-amber-200/60'
                : 'bg-rose-50 text-rose-700 border-rose-200/60'
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              healthPercent >= 80
                ? 'bg-emerald-500'
                : healthPercent >= 50
                  ? 'bg-amber-500 animate-pulse'
                  : 'bg-rose-500 animate-pulse'
            }`}
          />
          <span>
            {products.length > 0 ? `${healthPercent}% Healthy Inventory` : 'Inventory Ready'}
          </span>
        </div>
      </div>

      <div className="my-2 flex-1">
        <div className="flex items-center justify-between pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          <span>Items Needing Attention</span>
          <span className={itemsNeedingAttention.length > 0 ? 'text-amber-700 font-bold' : 'text-slate-400 font-medium'}>
            {itemsNeedingAttention.length === 1 ? '1 item' : `${itemsNeedingAttention.length} items`}
          </span>
        </div>

        {itemsNeedingAttention.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-7 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 mb-2">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <p className="text-xs font-semibold text-text-primary">
              {products.length === 0 ? 'No inventory tracked' : 'All items well-stocked'}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              {products.length === 0
                ? 'Add items to track stock safety'
                : 'No products currently need restock, unboxing, or calibration'}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
            {itemsNeedingAttention.map((item) => (
              <div
                key={`${item.id}-${item.type}`}
                className="flex items-center justify-between p-2 rounded-xl bg-surface/30 hover:bg-surface/60 transition-colors border border-border-subtle/50"
              >
                <div className="flex items-center gap-2.5 min-w-0 pr-2">
                  <ProductThumbnail name={item.name} category={item.category} size="sm" />
                  <div className="min-w-0">
                    {item.brand && (
                      <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block leading-tight">
                        {item.brand}
                      </span>
                    )}
                    <p className="text-xs font-semibold text-text-primary truncate">
                      {item.name}
                    </p>
                    <div className="flex items-center gap-1.5 text-[10px] mt-0.5">
                      <span className={`font-bold px-1.5 py-0.2 rounded border ${item.badgeColor}`}>
                        {item.badgeText}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="shrink-0">
                  {item.type === 'ready_to_unbox' ? (
                    <button
                      type="button"
                      disabled={loadingId === item.id}
                      onClick={async () => {
                        if (onUnbox) {
                          setLoadingId(item.id)
                          try {
                            await onUnbox(item.originalProduct)
                          } finally {
                            setLoadingId(null)
                          }
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-white hover:bg-surface/60 px-2 py-1 text-[11px] font-semibold text-dark-blue shadow-2xs cursor-pointer transition-colors disabled:opacity-50"
                    >
                      <Archive className="h-3 w-3 text-emerald-600" />
                      <span>Unbox</span>
                    </button>
                  ) : item.type === 'needs_restock' ? (
                    <button
                      type="button"
                      disabled={loadingId === item.id}
                      onClick={async () => {
                        if (onRestock) {
                          setLoadingId(item.id)
                          try {
                            await onRestock(item.originalProduct)
                          } finally {
                            setLoadingId(null)
                          }
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-primary hover:bg-dark-blue px-2 py-1 text-[11px] font-semibold text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <Plus className="h-3 w-3 stroke-[2.5]" />
                      <span>Restock</span>
                    </button>
                  ) : item.type === 'expired' ? (
                    <Link
                      to="/products"
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 px-2 py-1 text-[11px] font-semibold text-rose-700 shadow-2xs transition-colors cursor-pointer"
                      title="Expired item: click to review or replace in My Products"
                    >
                      <AlertTriangle className="h-3 w-3 text-rose-600" />
                      <span>Replace</span>
                    </Link>
                  ) : (
                    <Link
                      to="/products"
                      className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-white hover:bg-surface/60 px-2 py-1 text-[11px] font-semibold text-slate-700 shadow-2xs transition-colors cursor-pointer"
                      title="Click to calibrate pace or check item in My Products"
                    >
                      <span>Check</span>
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="pt-2.5 border-t border-border-subtle/70 flex items-center justify-between text-xs text-slate-600">
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          <span className="font-semibold text-text-primary">{healthyCount}</span>
          <span className="text-slate-500">
            Healthy ({products.length > 0 ? Math.round((healthyCount / products.length) * 100) : 100}%)
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-orange-500" />
          <span className="font-semibold text-orange-700">{lowCount}</span>
          <span className="text-slate-500">
            Low ({products.length > 0 ? Math.round((lowCount / products.length) * 100) : 0}%)
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-rose-500" />
          <span className="font-semibold text-rose-700">{atRiskCount}</span>
          <span className="text-slate-500">
            At Risk ({products.length > 0 ? Math.round((atRiskCount / products.length) * 100) : 0}%)
          </span>
        </div>
      </div>
    </div>
  )
}

export default PurchaseAdvice
