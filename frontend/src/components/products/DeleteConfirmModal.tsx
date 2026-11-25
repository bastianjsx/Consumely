import React from 'react'
import { AlertTriangle, Trash2, X } from 'lucide-react'
import type { Product } from '../../types/product.ts'

export interface DeleteConfirmModalProps {
  product: Product | null
  isOpen: boolean
  onClose: () => void
  onConfirm: (productId: string) => void
}

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  product,
  isOpen,
  onClose,
  onConfirm,
}) => {
  if (!isOpen || !product) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
    >
      <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl animate-in fade-in-50 zoom-in-95">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
            <AlertTriangle className="h-5 w-5" />
          </div>

          <div className="min-w-0 flex-1">
            <h3 id="delete-dialog-title" className="text-sm font-bold text-dark-blue">
              Remove Product?
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {product.name}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-dark-blue cursor-pointer transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 rounded-xl bg-rose-50/70 border border-rose-200/70 p-3.5 space-y-2 text-xs text-rose-900">
          <p className="font-semibold text-rose-950 text-[11px] uppercase tracking-wider">
            Impact on inventory history:
          </p>
          <ul className="space-y-1.5 list-disc list-inside text-[11px] leading-relaxed text-rose-800">
            <li>
              <strong>Permanent Deletion:</strong> All usage logs, calibrated burn rates, and opening records for this product will be permanently removed.
            </li>
            <li>
              <strong>Stash Removed:</strong> Any remaining active stock ({product.quantity} {product.unit}) and backups in stash will be discarded.
            </li>
            <li>
              <strong>Projections:</strong> This product will no longer be tracked in monthly budget forecasts or restock timelines.
            </li>
          </ul>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2 pt-3 border-t border-border-subtle">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-border-subtle px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-surface cursor-pointer transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm(product.id)
              onClose()
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700 cursor-pointer shadow-xs transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete Product</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export default DeleteConfirmModal
