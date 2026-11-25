import React from 'react'
import { Archive, Plus, MoreHorizontal, RotateCcw, ShoppingCart, Clock } from 'lucide-react'
import type { Product } from '../../types/product.ts'
import { ProductThumbnail } from '../common/ProductThumbnail.tsx'
import { ConditionBadge } from '../common/ConditionBadge.tsx'
import {
  getProductDepletion,
  getProductConditions,
  getCalculatedRemaining,
} from '../../services/productStorage.ts'

export interface ProductTableViewProps {
  products: Product[]
  onView: (product: Product) => void
  onRestock?: (product: Product) => Promise<void> | void
  onUnbox?: (product: Product) => Promise<void> | void
  onUndo?: (product: Product) => Promise<void> | void
  undoableMap?: Record<string, { previousQuantity: number; actionType?: 'empty' | 'unbox' }>
  onActionMenu?: (product: Product) => void
}

export const ProductTableView: React.FC<ProductTableViewProps> = ({
  products,
  onView,
  onRestock,
  onUnbox,
  onUndo,
  undoableMap,
  onActionMenu,
}) => {
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs table-fixed min-w-190">
          <thead>
            <tr className="border-b border-border-subtle/70 text-[11px] font-semibold text-slate-500">
              <th className="rounded-l-xl bg-surface/50 py-3 pl-4 pr-3 w-[32%] min-w-50">
                Product
              </th>
              <th className="bg-surface/50 py-3 px-3 w-[18%] min-w-32.5">
                Remaining
              </th>
              <th className="bg-surface/50 py-3 px-3 w-[16%] min-w-30">
                Lifespan
              </th>
              <th className="bg-surface/50 py-3 px-3 w-[16%] min-w-30">
                Condition
              </th>
              <th className="rounded-r-xl bg-surface/50 py-3 pr-4 pl-3 text-right w-[18%] min-w-45">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle/60">
            {products.map((product) => {
              const depletion = getProductDepletion(product)
              const conditions = getProductConditions(product)
              const remaining = getCalculatedRemaining(product)
              const packSize = product.packSize && product.packSize > 0 ? product.packSize : remaining
              const percentRemaining = depletion.isAdaptive
                ? Math.max(0, Math.min(100, Math.round((depletion.daysLeft / Math.max(1, depletion.lifespanDays)) * 100)))
                : Math.max(0, Math.min(100, packSize > 0 ? Math.round((remaining / packSize) * 100) : 100))

              const backups = Math.max(0, (product.packsBought || 1) - 1)
              const totalStockDays = depletion.daysLeft + backups * depletion.lifespanDays

              return (
                <tr
                  key={product.id}
                  className="hover:bg-surface/30 transition-colors group"
                >
                  <td className="py-3.5 pl-4 pr-3 align-middle">
                    <div className="flex items-center gap-3">
                      <ProductThumbnail
                        name={product.name}
                        category={product.category}
                        imageUrl={product.productImage}
                        size="sm"
                      />
                      <div className="min-w-0">
                        {product.brand && (
                          <span className="text-[9px] font-medium uppercase tracking-widest text-slate-400 block truncate leading-none mb-0.5">
                            {product.brand}
                          </span>
                        )}
                        <span
                          onClick={() => onView(product)}
                          className="text-xs sm:text-[13px] font-bold text-dark-blue truncate block hover:text-primary cursor-pointer transition-colors leading-tight"
                          title={product.name}
                        >
                          {product.name}
                        </span>
                        <div className="mt-1">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium ${
                              backups > 0
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            <ShoppingCart className="h-2.5 w-2.5 text-slate-400" />
                            <span>{backups} backup</span>
                          </span>
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-3 align-middle">
                    <div className="w-full max-w-32.5 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-dark-blue">
                          {remaining} <span className="text-slate-400 font-normal text-[11px]">{product.unit}</span>
                        </span>
                        <span className="text-[10px] font-semibold text-slate-400">
                          {percentRemaining}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 border border-slate-200/50">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            percentRemaining <= 20
                              ? 'bg-rose-500'
                              : percentRemaining <= 50
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                          }`}
                          style={{ width: `${percentRemaining}%` }}
                        />
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-3 align-middle">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-dark-blue">
                        <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span>
                          {depletion.daysLeft > 0 ? `~${depletion.daysLeft} days` : '0 days'}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-normal block pl-5">
                        {totalStockDays > 0 ? `~${totalStockDays} days total stock` : '0 days total stock'}
                      </span>
                    </div>
                  </td>

                  <td className="py-3.5 px-3 align-middle">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {conditions.map((cond) => (
                        <ConditionBadge
                          key={cond}
                          condition={cond}
                          minimalHealthy={conditions.length === 1 && cond === 'Healthy'}
                        />
                      ))}
                    </div>
                  </td>

                  <td className="py-3.5 pr-4 pl-3 text-right align-middle">
                    <div className="inline-flex items-center justify-end gap-1.5 flex-nowrap">
                      {backups > 0 && (
                        <button
                          type="button"
                          onClick={() => onUnbox?.(product)}
                          title={`Unbox backup package (${backups} in stash)`}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors cursor-pointer border border-emerald-200/80 shadow-2xs shrink-0"
                        >
                          <Archive className="h-3 w-3 text-emerald-600" />
                          <span>Unbox</span>
                        </button>
                      )}

                      {undoableMap?.[product.id] && (
                        <button
                          type="button"
                          onClick={() => onUndo?.(product)}
                          title={
                            undoableMap[product.id].actionType === 'unbox'
                              ? 'Undo unbox: return 1 backup to stash'
                              : `Undo: restore back to ${undoableMap[product.id].previousQuantity} ${product.unit}`
                          }
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 transition-colors cursor-pointer border border-emerald-200/80 shadow-2xs shrink-0"
                        >
                          <RotateCcw className="h-3 w-3 text-emerald-600" />
                          <span>Undo</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onRestock?.(product)}
                        title="Restock Product"
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-slate-600 hover:text-primary hover:bg-primary/5 transition-colors cursor-pointer border border-slate-200 hover:border-primary/20 shadow-2xs shrink-0"
                      >
                        <Plus className="h-3 w-3 text-primary" />
                        <span>Restock</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onActionMenu ? onActionMenu(product) : onView(product)
                        }
                        title="More actions"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-dark-blue cursor-pointer transition-colors border border-transparent hover:border-slate-200 shrink-0"
                        aria-label={`More actions for ${product.name}`}
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default ProductTableView
