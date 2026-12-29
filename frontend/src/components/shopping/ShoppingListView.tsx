import React, { useMemo, useState } from 'react'
import { Calendar, Check, CheckCircle2, Minus, Plus } from 'lucide-react'
import { formatRupiah } from '../../utils/formatters.ts'
import { RestockAlertRow } from '../common/RestockAlertRow.tsx'
import type { AutoFilterKey, AutoShoppingProduct } from '../../types/shopping.ts'

const FILTER_KEYS: AutoFilterKey[] = [
  'All',
  'Out of Stock',
  'Low Stock',
  'Expired',
  'Expiring Soon',
  '0 Backup',
]

interface ShoppingListViewProps {
  items: AutoShoppingProduct[]
  isLoading: boolean
  isConfirming: boolean
  selectedIds: Set<string>
  quantities: Record<string, number>
  onQuantityChange: (productId: string, quantity: number) => void
  onToggleSelect: (productId: string) => void
  onSelectAll: (productIds: string[]) => void
  onClearSelection: () => void
  onConfirmRestock: () => Promise<void>
}

export const ShoppingListView: React.FC<ShoppingListViewProps> = ({
  items,
  isLoading,
  isConfirming,
  selectedIds,
  quantities,
  onQuantityChange,
  onToggleSelect,
  onSelectAll,
  onClearSelection,
  onConfirmRestock,
}) => {
  const [autoFilter, setAutoFilter] = useState<AutoFilterKey>('All')

  const getQty = (productId: string) => Math.max(1, quantities[productId] ?? 1)

  const filterCounts = useMemo(() => {
    const counts: Record<AutoFilterKey, number> = {
      All: items.length,
      'Out of Stock': 0,
      'Low Stock': 0,
      Expired: 0,
      'Expiring Soon': 0,
      '0 Backup': 0,
    }
    items.forEach(({ reasons }) => {
      reasons.forEach((r) => {
        counts[r] += 1
      })
    })
    return counts
  }, [items])

  const filteredItems = useMemo(() => {
    if (autoFilter === 'All') return items
    return items.filter(({ reasons }) => reasons.includes(autoFilter))
  }, [items, autoFilter])

  const timelineGroups = useMemo(() => {
    const urgent = filteredItems.filter((i) => i.effectiveDays <= 7)
    const upcoming = filteredItems.filter((i) => i.effectiveDays > 7 && i.effectiveDays <= 30)
    const later = filteredItems.filter((i) => i.effectiveDays > 30)

    const calcSubtotal = (list: AutoShoppingProduct[]) =>
      list.reduce(
        (s, i) =>
          s + (Number(i.product.purchasePrice) || 0) * Math.max(1, quantities[i.product.id] ?? 1),
        0
      )

    const groups: {
      key: string
      label: string
      urgency: 'critical' | 'warning' | 'normal'
      items: AutoShoppingProduct[]
      subtotal: number
    }[] = []

    if (urgent.length > 0) {
      groups.push({
        key: 'urgent',
        label: 'Urgent · Within 7 days',
        urgency: 'critical',
        items: urgent,
        subtotal: calcSubtotal(urgent),
      })
    }
    if (upcoming.length > 0) {
      groups.push({
        key: 'upcoming',
        label: 'Upcoming · 8 to 30 days',
        urgency: 'warning',
        items: upcoming,
        subtotal: calcSubtotal(upcoming),
      })
    }
    if (later.length > 0) {
      groups.push({
        key: 'later',
        label: 'Later · More than 30 days',
        urgency: 'normal',
        items: later,
        subtotal: calcSubtotal(later),
      })
    }

    return groups
  }, [filteredItems, quantities])

  const selectedItems = useMemo(
    () => items.filter((item) => selectedIds.has(item.product.id)),
    [items, selectedIds]
  )

  const selectedTotal = useMemo(
    () =>
      selectedItems.reduce(
        (sum, { product }) =>
          sum + (Number(product.purchasePrice) || 0) * Math.max(1, quantities[product.id] ?? 1),
        0
      ),
    [selectedItems, quantities]
  )

  const selectedUnitsCount = useMemo(
    () =>
      selectedItems.reduce(
        (sum, { product }) => sum + Math.max(1, quantities[product.id] ?? 1),
        0
      ),
    [selectedItems, quantities]
  )

  const allFilteredSelected =
    filteredItems.length > 0 &&
    filteredItems.every((item) => selectedIds.has(item.product.id))

  return (
    <section className="rounded-2xl border border-border-subtle bg-white p-3 sm:p-5 shadow-[0_2px_12px_rgba(38,61,89,0.03)] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {FILTER_KEYS.map((key) => {
            const active = autoFilter === key
            return (
              <button
                key={key}
                type="button"
                onClick={() => setAutoFilter(key)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer border ${
                  active
                    ? 'bg-dark-blue text-white border-dark-blue'
                    : 'bg-slate-50 text-slate-600 border-border-subtle hover:bg-slate-100'
                }`}
              >
                <span>{key === 'Expired' ? 'Expiring / Expired' : key}</span>
                <span
                  className={`rounded-full px-1.5 text-[10px] ${
                    active ? 'bg-white/20 text-white' : 'bg-white text-slate-500'
                  }`}
                >
                  {filterCounts[key]}
                </span>
              </button>
            )
          })}
        </div>

        {filteredItems.length > 0 && (
          <button
            type="button"
            onClick={() =>
              allFilteredSelected
                ? onClearSelection()
                : onSelectAll(filteredItems.map((i) => i.product.id))
            }
            className="rounded-lg border border-border-subtle bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer transition-colors"
          >
            {allFilteredSelected ? 'Deselect All' : 'Select All'}
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3 py-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-14 rounded-xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : timelineGroups.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border-subtle py-12 px-4 text-center">
          <CheckCircle2 className="h-8 w-8 text-emerald-500 mb-2" />
          <p className="text-sm font-semibold text-slate-700">All caught up!</p>
          <p className="text-xs text-slate-400 mt-1 max-w-xs">
            No products match {autoFilter === 'All' ? 'any restock alerts' : `"${autoFilter}"`}{' '}
            right now.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {timelineGroups.map((group) => (
            <div key={group.key} className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      group.urgency === 'critical'
                        ? 'bg-rose-500'
                        : group.urgency === 'warning'
                          ? 'bg-amber-500'
                          : 'bg-primary'
                    }`}
                  />
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-dark-blue">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    {group.label}
                  </span>
                </div>
                <span className="text-[11px] font-semibold text-slate-500">
                  {group.items.length} {group.items.length === 1 ? 'item' : 'items'} · Est.{' '}
                  {formatRupiah(group.subtotal)}
                </span>
              </div>

              <div className="divide-y divide-border-subtle/60 rounded-xl border border-border-subtle/70 bg-surface/20 overflow-hidden">
                {group.items.map((item) => {
                  const { product } = item
                  const isChecked = selectedIds.has(product.id)
                  const qty = getQty(product.id)
                  const lineTotal = (Number(product.purchasePrice) || 0) * qty

                  return (
                    <RestockAlertRow
                      key={product.id}
                      item={item}
                      price={lineTotal}
                      priceSubtext={`${qty > 1 ? `${qty} × ` : ''}${
                        product.packSize || product.quantity || 1
                      } ${product.unit}`}
                      isSelected={isChecked}
                      onClick={() => onToggleSelect(product.id)}
                      className="px-4 py-3"
                      leadingSlot={
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            onToggleSelect(product.id)
                          }}
                          aria-label={`Select ${product.name} to restock`}
                          aria-pressed={isChecked}
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer ${
                            isChecked
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-slate-300 bg-white hover:border-emerald-600 text-transparent'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      }
                      trailingSlot={
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center rounded-lg border border-border-subtle bg-white shadow-2xs"
                        >
                          <button
                            type="button"
                            disabled={qty <= 1}
                            onClick={() => onQuantityChange(product.id, Math.max(1, qty - 1))}
                            aria-label={`Decrease purchase quantity for ${product.name}`}
                            className="p-1.5 text-slate-500 hover:text-dark-blue disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed transition-colors"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="min-w-7 text-center text-xs font-bold text-text-primary px-1">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => onQuantityChange(product.id, qty + 1)}
                            aria-label={`Increase purchase quantity for ${product.name}`}
                            className="p-1.5 text-slate-500 hover:text-dark-blue cursor-pointer transition-colors"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      }
                    />
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedItems.length > 0 && (
        <div className="sticky bottom-4 z-20 rounded-2xl border border-border-subtle bg-white/95 backdrop-blur-xs p-4 shadow-[0_10px_30px_rgba(38,61,89,0.12)] space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-text-primary">
                {selectedItems.length} {selectedItems.length === 1 ? 'item' : 'items'} selected
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {selectedUnitsCount} {selectedUnitsCount === 1 ? 'unit' : 'units'} · Estimated purchase total
              </p>
            </div>
            <div className="text-right">
              <p className="text-[11px] font-medium text-slate-500">Estimated Total</p>
              <p className="whitespace-nowrap text-lg font-extrabold text-dark-blue leading-tight">
                {formatRupiah(selectedTotal)}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-border-subtle/70 pt-3">
            <button
              type="button"
              disabled={isConfirming}
              onClick={onClearSelection}
              className="rounded-full border border-border-subtle bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-text-primary cursor-pointer transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isConfirming}
              onClick={() => void onConfirmRestock()}
              className="inline-flex items-center gap-1.5 rounded-full bg-primary hover:bg-dark-blue px-5 py-2 text-xs font-semibold text-white shadow-sm active:scale-[0.98] cursor-pointer transition-all disabled:opacity-60"
            >
              <Check className="h-3.5 w-3.5 stroke-[2.5]" />
              <span>{isConfirming ? 'Restocking...' : 'Proceed to Restock'}</span>
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
