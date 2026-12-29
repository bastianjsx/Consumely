import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, ChevronRight, Wallet, Calendar } from 'lucide-react'
import { addDays } from 'date-fns'
import type { Product } from '../../types/product.ts'
import { formatDateDisplay } from '../../utils/dateUtils.ts'
import { formatRupiah } from '../../utils/formatters.ts'
import { getRestockAlerts } from '../../utils/restockAlerts.ts'
import { RestockAlertRow } from '../common/RestockAlertRow.tsx'
import type { AutoShoppingProduct } from '../../types/shopping.ts'

interface RunoutTimelineProps {
  products: Product[]
  isLoading?: boolean
  onRestock?: (product: Product) => Promise<void> | void
}

const computeFutureDateStr = (days: number, nowMs: number): string => {
  return formatDateDisplay(addDays(new Date(nowMs), days))
}

export const RunoutTimeline: React.FC<RunoutTimelineProps> = ({ products, onRestock }) => {
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [currentTime] = useState<number>(() => Date.now())

  const restockItems = useMemo(
    () => getRestockAlerts(products, currentTime),
    [products, currentTime]
  )

  const totalRestockBudget = useMemo(
    () =>
      restockItems.reduce(
        (sum, { product }) => sum + (Number(product.purchasePrice) || 0),
        0
      ),
    [restockItems]
  )

  const timelineGroups = useMemo(() => {
    const critical = restockItems.filter((i) => i.effectiveDays <= 7)
    const warning = restockItems.filter((i) => i.effectiveDays > 7 && i.effectiveDays <= 30)
    const future = restockItems.filter((i) => i.effectiveDays > 30)

    const groups: {
      dateLabel: string
      timeLabel: string
      urgency: 'critical' | 'warning' | 'normal'
      items: AutoShoppingProduct[]
    }[] = []

    const pushGroup = (
      items: AutoShoppingProduct[],
      urgency: 'critical' | 'warning' | 'normal',
      customLabel?: string
    ) => {
      if (items.length === 0) return
      const avgDays = Math.round(
        items.reduce((s, i) => s + i.effectiveDays, 0) / items.length
      )
      const groupCost = items.reduce(
        (s, i) => s + (Number(i.product.purchasePrice) || 0),
        0
      )
      const itemLabel = items.length === 1 ? 'item' : 'items'
      const costStr = `Est. ${formatRupiah(groupCost)}`

      let timeLabel = `In ~${avgDays} days (${items.length} ${itemLabel} · ${costStr})`
      if (urgency === 'critical') {
        timeLabel =
          avgDays === 0
            ? `Today (${items.length} ${itemLabel} · ${costStr})`
            : `In ~${avgDays} days (Urgent · ${costStr})`
      }

      groups.push({
        dateLabel: customLabel || computeFutureDateStr(avgDays, currentTime),
        timeLabel,
        urgency,
        items,
      })
    }

    pushGroup(critical, 'critical')
    pushGroup(warning, 'warning')
    pushGroup(future, 'normal', 'More than 1 month')

    return groups
  }, [restockItems, currentTime])

  return (
    <div className="rounded-2xl border border-border-subtle bg-white p-4 sm:p-5 shadow-[0_2px_12px_rgba(38,61,89,0.03)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border-subtle/70">
        <div className="flex flex-wrap items-center gap-2.5">
          <h3 className="text-[15px] font-semibold text-text-primary">Runout Timeline</h3>
          <span className="inline-flex items-center gap-1.5 rounded-md bg-surface px-2.5 py-1 text-[11px] font-semibold text-dark-blue">
            <Wallet className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span>Est. Budget: {formatRupiah(totalRestockBudget)}</span>
          </span>
        </div>

        <Link
          to="/products"
          className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-surface/60 hover:text-dark-blue transition-colors shadow-2xs cursor-pointer self-start sm:self-auto"
        >
          <span>View all products</span>
          <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
        </Link>
      </div>

      {timelineGroups.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-surface text-slate-400 mb-2.5">
            <Calendar className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-text-primary">No upcoming restocks</p>
          <p className="text-xs text-slate-500 mt-1 max-w-sm">
            {products.length === 0
              ? 'Add products to your inventory to generate your automatic runout schedule.'
              : 'All products currently have sufficient stock or no depletion schedule set.'}
          </p>
        </div>
      ) : (
        <div className="relative mt-4 pl-4 sm:pl-6 space-y-6 before:absolute before:left-2 sm:before:left-3 before:top-2 before:bottom-4 before:w-0.5 before:bg-slate-200">
          {timelineGroups.map((group, groupIdx) => (
            <div key={groupIdx} className="relative">
              <div className="flex items-center gap-2 mb-2">
                <span
                  className={`absolute -left-4 sm:-left-6 flex h-4.5 w-4.5 items-center justify-center rounded-full border-2 border-white ${
                    group.urgency === 'critical'
                      ? 'bg-red-500 ring-3 ring-red-100'
                      : group.urgency === 'warning'
                        ? 'bg-amber-500 ring-3 ring-amber-100'
                        : 'bg-primary ring-3 ring-blue-100'
                  }`}
                  aria-hidden="true"
                />
                <span className="text-xs font-bold text-dark-blue flex items-center gap-1.5 ml-2">
                  <Calendar className="h-3.5 w-3.5 text-slate-500" />
                  {group.dateLabel}
                </span>
                <span className="text-[11px] text-slate-500 font-medium">
                  • {group.timeLabel}
                </span>
              </div>

              <div className="space-y-2 ml-2">
                {group.items.map((item) => (
                  <RestockAlertRow
                    key={item.product.id}
                    item={item}
                    showCategory
                    showStashWhenNonZero
                    className="p-3 rounded-xl bg-surface/30 hover:bg-surface/60 border border-border-subtle/60"
                    trailingSlot={
                      <button
                        type="button"
                        disabled={loadingId === item.product.id}
                        onClick={async () => {
                          if (onRestock) {
                            setLoadingId(item.product.id)
                            try {
                              await onRestock(item.product)
                            } finally {
                              setLoadingId(null)
                            }
                          }
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-primary hover:bg-dark-blue px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50"
                      >
                        <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                        <span>Restock</span>
                      </button>
                    }
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default RunoutTimeline
