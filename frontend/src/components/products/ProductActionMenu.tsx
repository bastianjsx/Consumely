import React from 'react'
import { Pencil, History, ChevronRight, X, MoreHorizontal, ArchiveX, PackageX } from 'lucide-react'
import type { Product } from '../../types/product.ts'
import { getProductConditions, getCalculatedRemaining } from '../../services/productStorage.ts'
import { ConditionBadge } from '../common/ConditionBadge.tsx'

export interface ProductActionMenuProps {
  product: Product | null
  isOpen: boolean
  onClose: () => void
  onEdit: (product: Product) => void
  onView: (product: Product) => void
  onEmptyStash?: (product: Product) => void
  onMarkEmpty?: (product: Product) => void
}

export const ProductActionMenu: React.FC<ProductActionMenuProps> = ({
  product,
  isOpen,
  onClose,
  onEdit,
  onView,
  onEmptyStash,
  onMarkEmpty,
}) => {
  if (!isOpen || !product) return null

  const conditions = getProductConditions(product)
  const remaining = getCalculatedRemaining(product)
  const backups = Math.max(0, (product.packsBought || 1) - 1)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="contextual-action-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 animate-in fade-in-50 duration-150 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-white text-slate-800 p-5 shadow-2xl border border-border-subtle animate-in zoom-in-95 duration-150 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between pb-3 border-b border-border-subtle">
          <div>
            {product.brand && (
              <span className="text-[10px] font-bold uppercase tracking-wider text-primary truncate block mb-0.5">
                {product.brand}
              </span>
            )}
            <h3 id="contextual-action-title" className="text-lg font-bold text-dark-blue leading-tight">
              {product.name}
            </h3>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              {conditions.map((cond) => (
                <ConditionBadge key={cond} condition={cond} />
              ))}
              <span className="text-xs font-medium text-slate-500">
                {remaining} {product.unit} remaining
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close action menu"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-surface hover:text-dark-blue transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
          <span>Product actions</span>
          <MoreHorizontal className="h-4 w-4 text-slate-400" />
        </div>

        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => {
              onEdit(product)
              onClose()
            }}
            className="w-full flex items-center justify-between p-2.5 rounded-xl text-left hover:bg-surface transition-colors group cursor-pointer border border-transparent hover:border-border-subtle"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/20 shrink-0">
                <Pencil className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-dark-blue group-hover:text-primary transition-colors">
                  Edit Product
                </p>
                <p className="text-[11px] text-slate-500">
                  Update product information
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-dark-blue transition-colors" />
          </button>

          <button
            type="button"
            onClick={() => {
              onView(product)
              onClose()
            }}
            className="w-full flex items-center justify-between p-2.5 rounded-xl text-left hover:bg-surface transition-colors group cursor-pointer border border-transparent hover:border-border-subtle"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface text-slate-700 border border-border-subtle shrink-0">
                <History className="h-4 w-4 text-slate-600" />
              </div>
              <div>
                <p className="text-xs font-semibold text-dark-blue group-hover:text-primary transition-colors">
                  View History
                </p>
                <p className="text-[11px] text-slate-500">
                  See previous usage and restocks
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-dark-blue transition-colors" />
          </button>

          {onMarkEmpty && (
            <button
              type="button"
              disabled={product.quantity <= 0}
              onClick={() => {
                if (product.quantity > 0) {
                  onMarkEmpty(product)
                  onClose()
                }
              }}
              className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left transition-colors group border border-transparent ${
                product.quantity > 0
                  ? 'hover:bg-surface hover:border-border-subtle cursor-pointer'
                  : 'opacity-40 cursor-not-allowed'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-500/10 text-rose-600 border border-rose-500/20 shrink-0">
                  <PackageX className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-dark-blue group-hover:text-rose-600 transition-colors">
                    Mark as Empty
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {product.quantity > 0
                      ? 'Mark active package as depleted'
                      : 'Product is already empty'}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-dark-blue transition-colors" />
            </button>
          )}

          <button
            type="button"
            disabled={backups <= 0}
            onClick={() => {
              if (backups > 0 && onEmptyStash) {
                onEmptyStash(product)
                onClose()
              }
            }}
            className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left transition-colors group border border-transparent ${
              backups > 0
                ? 'hover:bg-surface hover:border-border-subtle cursor-pointer'
                : 'opacity-40 cursor-not-allowed'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 border border-amber-500/20 shrink-0">
                <ArchiveX className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-dark-blue group-hover:text-amber-700 transition-colors">
                  Empty Stash
                </p>
                <p className="text-[11px] text-slate-500">
                  {backups > 0
                    ? `Clear ${backups} backup package${backups > 1 ? 's' : ''} from stash`
                    : 'No backups currently in stash'}
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-dark-blue transition-colors" />
          </button>
        </div>
      </div>
    </div>
  )
}

export default ProductActionMenu
