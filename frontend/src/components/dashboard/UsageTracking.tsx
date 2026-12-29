import React, { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Clock, ChevronRight } from 'lucide-react'
import { toast } from 'sonner'
import type { Product, ProductFormData } from '../../types/product.ts'
import {
  getProductDepletion,
  deleteStoredProduct,
  updateStoredProduct,
} from '../../services/productStorage.ts'
import { productApi } from '../../services/productApi.ts'
import { useInvalidateProducts } from '../../hooks/useProductsQuery.ts'
import { useProductActions } from '../../hooks/useProductActions.ts'
import { ProductTableView } from '../products/ProductTableView.tsx'
import { ProductDetailModal } from '../products/ProductDetailModal.tsx'
import { ProductFormModal } from '../products/ProductFormModal.tsx'
import { ProductActionMenu } from '../products/ProductActionMenu.tsx'
import { DeleteConfirmModal } from '../products/DeleteConfirmModal.tsx'

interface UsageTrackingProps {
  products: Product[]
  isLoading?: boolean
}

export const UsageTracking: React.FC<UsageTrackingProps> = ({ products, isLoading }) => {
  const invalidateProducts = useInvalidateProducts()
  const {
    undoProductMap,
    handleRestock,
    handleUnbox,
    handleMarkEmpty,
    handleEmptyStash,
    handleUndo,
  } = useProductActions()

  const [productToView, setProductToView] = useState<Product | null>(null)
  const [productToEdit, setProductToEdit] = useState<Product | null>(null)
  const [productToDelete, setProductToDelete] = useState<Product | null>(null)
  const [actionMenuProduct, setActionMenuProduct] = useState<Product | null>(null)
  const [detailModalTab, setDetailModalTab] = useState<'overview' | 'history'>('overview')

  const lowestLifespanProducts = useMemo(() => {
    return [...products]
      .sort((a, b) => {
        if (a.quantity <= 0 && b.quantity > 0) return -1
        if (b.quantity <= 0 && a.quantity > 0) return 1

        const depA = getProductDepletion(a)
        const depB = getProductDepletion(b)

        if (depA.daysLeft !== depB.daysLeft) {
          return depA.daysLeft - depB.daysLeft
        }
        if (depA.lifespanDays !== depB.lifespanDays) {
          return depA.lifespanDays - depB.lifespanDays
        }
        return a.name.localeCompare(b.name)
      })
      .slice(0, 5)
  }, [products])

  const handleSaveProduct = async (formData: ProductFormData) => {
    if (!productToEdit) return
    try {
      await productApi.update(productToEdit.id, formData)
    } catch {
      updateStoredProduct(productToEdit.id, formData)
    }
    await invalidateProducts()
    toast.success(`Successfully updated "${formData.name}"!`)
    setProductToEdit(null)
  }

  const handleDeleteProduct = async (productId: string) => {
    try {
      await productApi.delete(productId)
    } catch {
      deleteStoredProduct(productId)
    }
    await invalidateProducts()
    toast.info('Deleted product successfully.')
    setProductToDelete(null)
    setProductToView(null)
  }

  return (
    <div className="rounded-2xl border border-border-subtle bg-white p-4 sm:p-5 shadow-[0_2px_12px_rgba(38,61,89,0.03)] relative">

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border-subtle/70">
        <div className="flex items-center gap-2">
          <h3 className="text-[15px] font-semibold text-text-primary">Product Tracking</h3>
          <span className="text-[11px] font-semibold text-slate-500 bg-surface px-2 py-0.5 rounded-md">
            Lowest Lifespan (5)
          </span>
        </div>

        <Link
          to="/products"
          className="inline-flex items-center gap-1.5 rounded-lg bg-surface px-3 py-1.5 text-xs font-semibold text-dark-blue hover:bg-surface-active transition-colors cursor-pointer self-start sm:self-auto"
        >
          <span>View all products</span>
          <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
        </Link>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-10 text-slate-400 text-xs">
          Loading tracked products...
        </div>
      ) : lowestLifespanProducts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-surface text-slate-400 mb-2.5">
            <Clock className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-text-primary">No products currently tracked</p>
          <p className="text-xs text-slate-500 mt-1 max-w-sm">
            Add products to your inventory to monitor daily usage and consumption.
          </p>
        </div>
      ) : (
        <div className="mt-3">
          <ProductTableView
            products={lowestLifespanProducts}
            onView={(prod) => {
              setDetailModalTab('overview')
              setProductToView(prod)
            }}
            onRestock={handleRestock}
            onUnbox={handleUnbox}
            onUndo={handleUndo}
            undoableMap={undoProductMap}
            onActionMenu={(prod) => setActionMenuProduct(prod)}
          />
        </div>
      )}

      <ProductDetailModal
        key={productToView ? `${productToView.id}_${detailModalTab}` : 'none'}
        product={productToView}
        isOpen={Boolean(productToView)}
        initialTab={detailModalTab}
        onClose={() => setProductToView(null)}
        onEdit={(prod) => setProductToEdit(prod)}
        onDelete={(prod) => setProductToDelete(prod)}
      />

      <ProductFormModal
        key={productToEdit ? productToEdit.id : 'none'}
        isOpen={Boolean(productToEdit)}
        onClose={() => setProductToEdit(null)}
        onSave={handleSaveProduct}
        productToEdit={productToEdit}
      />

      <ProductActionMenu
        product={actionMenuProduct}
        isOpen={Boolean(actionMenuProduct)}
        onClose={() => setActionMenuProduct(null)}
        onEdit={(prod) => setProductToEdit(prod)}
        onView={(prod) => {
          setDetailModalTab('history')
          setProductToView(prod)
        }}
        onEmptyStash={handleEmptyStash}
        onMarkEmpty={handleMarkEmpty}
      />

      <DeleteConfirmModal
        product={productToDelete}
        isOpen={Boolean(productToDelete)}
        onClose={() => setProductToDelete(null)}
        onConfirm={handleDeleteProduct}
      />
    </div>
  )
}

export default UsageTracking
