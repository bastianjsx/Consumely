import React, { useState, useEffect, useMemo } from 'react'
import {
  Search,
  Filter,
  ArrowUpDown,
  Package,
  RotateCcw,
} from 'lucide-react'
import { toast } from 'sonner'
import type { Product, ProductFormData, SortOption, ProductCondition } from '../types/product.ts'
import { productApi } from '../services/productApi.ts'
import {
  getProductConditions,
  getDaysUntilDepletion,
  resetStoredProductsToDefault,
  updateStoredProduct,
  addStoredProduct,
  deleteStoredProduct,
} from '../services/productStorage.ts'
import { useProductsQuery, useInvalidateProducts } from '../hooks/useProductsQuery.ts'
import { useProductActions } from '../hooks/useProductActions.ts'
import { ProductTableView } from '../components/products/ProductTableView.tsx'
import { ProductFormModal } from '../components/products/ProductFormModal.tsx'
import { ProductDetailModal } from '../components/products/ProductDetailModal.tsx'
import { DeleteConfirmModal } from '../components/products/DeleteConfirmModal.tsx'
import { ProductActionMenu } from '../components/products/ProductActionMenu.tsx'
import { StatusFilterDropdown } from '../components/products/StatusFilterDropdown.tsx'
import { CustomDropdown } from '../components/common/CustomDropdown.tsx'

export const MyProducts: React.FC = () => {
  const { data, isLoading } = useProductsQuery()
  const invalidateProducts = useInvalidateProducts()
  const {
    undoProductMap,
    handleRestock,
    handleUnbox,
    handleMarkEmpty,
    handleEmptyStash,
    handleUndo,
  } = useProductActions()
  const products = useMemo(() => data?.products ?? [], [data?.products])
  const isBackendConnected = data?.isLive ?? true

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('All')
  const [selectedStatus, setSelectedStatus] = useState<string>('All')
  const [sortBy, setSortBy] = useState<SortOption>('urgency')

  const [isFormModalOpen, setIsFormModalOpen] = useState(false)
  const [productToEdit, setProductToEdit] = useState<Product | null>(null)
  const [productToView, setProductToView] = useState<Product | null>(null)
  const [detailModalTab, setDetailModalTab] = useState<'overview' | 'history'>('overview')
  const [productToDelete, setProductToDelete] = useState<Product | null>(null)
  const [actionMenuProduct, setActionMenuProduct] = useState<Product | null>(null)

  const [currentPage, setCurrentPage] = useState<number>(1)
  const pageSize = 8

  useEffect(() => {
    const handleOpenAdd = () => {
      setProductToEdit(null)
      setIsFormModalOpen(true)
    }

    window.addEventListener('consumely_open_add_product', handleOpenAdd)
    return () => {
      window.removeEventListener('consumely_open_add_product', handleOpenAdd)
    }
  }, [])

  const statusCounts = useMemo(() => {
    const counts = {
      All: products.length,
      Healthy: 0,
      'In Stock': 0,
      'Low Stock': 0,
      Critical: 0,
      'Expiring Soon': 0,
      Expired: 0,
      'Out of Stock': 0,
    }

    products.forEach((p) => {
      const conds = getProductConditions(p)
      conds.forEach((c) => {
        if (counts[c] !== undefined) {
          counts[c]++
        }
      })

      const backups = Math.max(0, (p.packsBought || 1) - 1)
      if ((p.quantity > 0 || backups > 0) && !conds.includes('Expired')) {
        counts['In Stock']++
      }

      if (conds.includes('Critical') && !conds.includes('Low Stock') && p.quantity > 0) {
        counts['Low Stock']++
      }
    })

    return counts
  }, [products])

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      Skincare: 0,
      Haircare: 0,
      Bodycare: 0,
      Mouthcare: 0,
      Vitamins: 0,
      Other: 0,
    }

    products.forEach((p) => {
      if (counts[p.category] !== undefined) {
        counts[p.category]++
      } else if ((p.category as string) === 'Toiletries') {
        counts.Bodycare++
      } else {
        counts.Other++
      }
    })

    return counts
  }, [products])

  const categoryOptions = useMemo(
    () => [
      { value: 'All', label: `All Categories (${products.length})` },
      { value: 'Skincare', label: `Skincare (${categoryCounts.Skincare})` },
      { value: 'Haircare', label: `Haircare (${categoryCounts.Haircare})` },
      { value: 'Bodycare', label: `Bodycare (${categoryCounts.Bodycare})` },
      { value: 'Mouthcare', label: `Mouthcare (${categoryCounts.Mouthcare})` },
      { value: 'Vitamins', label: `Vitamins (${categoryCounts.Vitamins})` },
      { value: 'Other', label: `Other (${categoryCounts.Other})` },
    ],
    [products.length, categoryCounts]
  )

  const filteredAndSortedProducts = useMemo(() => {
    return products
      .filter((p) => {

        const q = searchQuery.toLowerCase().trim()
        const matchesSearch =
          !q ||
          p.name.toLowerCase().includes(q) ||
          Boolean(p.brand && p.brand.toLowerCase().includes(q))

        const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory

        const conds = getProductConditions(p)
        let matchesStatus = true
        if (selectedStatus === 'In Stock') {
          const backups = Math.max(0, (p.packsBought || 1) - 1)
          matchesStatus = (p.quantity > 0 || backups > 0) && !conds.includes('Expired')
        } else if (selectedStatus === 'Low Stock') {
          matchesStatus =
            p.quantity > 0 && (conds.includes('Low Stock') || conds.includes('Critical'))
        } else if (selectedStatus === 'Expiring Soon') {
          matchesStatus = conds.includes('Expiring Soon')
        } else if (selectedStatus === 'Expired') {
          matchesStatus = conds.includes('Expired')
        } else if (selectedStatus === 'Out of Stock') {
          const backups = Math.max(0, (p.packsBought || 1) - 1)
          matchesStatus = (p.quantity <= 0 && backups <= 0) || conds.includes('Out of Stock')
        } else if (selectedStatus !== 'All') {
          matchesStatus = conds.includes(selectedStatus as ProductCondition)
        }

        return matchesSearch && matchesCategory && matchesStatus
      })
      .sort((a, b) => {
        switch (sortBy) {
          case 'urgency': {

            if (a.quantity <= 0 && b.quantity > 0) return -1
            if (b.quantity <= 0 && a.quantity > 0) return 1

            const daysA = getDaysUntilDepletion(a) ?? Infinity
            const daysB = getDaysUntilDepletion(b) ?? Infinity
            if (daysA !== daysB) return daysA - daysB

            const expA = a.expirationDate ? new Date(a.expirationDate).getTime() : Infinity
            const expB = b.expirationDate ? new Date(b.expirationDate).getTime() : Infinity
            if (expA !== expB) return expA - expB

            return a.name.localeCompare(b.name)
          }
          case 'name-asc':
            return a.name.localeCompare(b.name)
          case 'name-desc':
            return b.name.localeCompare(a.name)
          case 'qty-asc':
            return a.quantity - b.quantity
          case 'qty-desc':
            return b.quantity - a.quantity
          case 'exp-asc': {
            const timeA = a.expirationDate ? new Date(a.expirationDate).getTime() : Infinity
            const timeB = b.expirationDate ? new Date(b.expirationDate).getTime() : Infinity
            return timeA - timeB
          }
          case 'price-desc':
            return b.purchasePrice - a.purchasePrice
          default:
            return 0
        }
      })
  }, [products, searchQuery, selectedCategory, selectedStatus, sortBy])

  const totalPages = Math.max(1, Math.ceil(filteredAndSortedProducts.length / pageSize))
  const startIndex = (currentPage - 1) * pageSize
  const paginatedProducts = filteredAndSortedProducts.slice(startIndex, startIndex + pageSize)

  const handleSaveProduct = async (formData: ProductFormData) => {
    try {
      if (productToEdit) {
        if (isBackendConnected) {
          await productApi.update(productToEdit.id, formData)
        } else {
          updateStoredProduct(productToEdit.id, formData)
        }
        toast.success(`Successfully updated "${formData.name}"!`)
      } else {
        if (isBackendConnected) {
          await productApi.create(formData)
        } else {
          addStoredProduct(formData)
        }
        toast.success(`Successfully added "${formData.name}" to inventory!`)
      }
      setIsFormModalOpen(false)
      setProductToEdit(null)
      invalidateProducts()
    } catch (err: unknown) {
      console.error(err)
      const msg = err instanceof Error ? err.message : 'Failed to save product'
      toast.error(msg)
    }
  }

  const handleDeleteProduct = async (productId: string) => {
    try {
      const product = products.find((p) => p.id === productId)
      if (isBackendConnected) {
        await productApi.delete(productId)
      } else {
        deleteStoredProduct(productId)
      }
      invalidateProducts()
      toast.info(`Deleted "${product ? product.name : 'Product'}" successfully.`)
    } catch (err: unknown) {
      console.error(err)
      const msg = err instanceof Error ? err.message : 'Failed to delete product'
      toast.error(msg)
    }
  }

  const handleResetDefaults = () => {
    if (window.confirm('Reset local offline cache to initial presets?')) {
      resetStoredProductsToDefault()
      invalidateProducts()
      toast.info('Reset offline product cache to default presets.')
    }
  }

  return (
    <div className="space-y-4">

      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: 'All', label: 'All Products', count: statusCounts.All, dot: 'bg-primary' },
          {
            key: 'In Stock',
            label: 'In Stock',
            count: statusCounts['In Stock'],
            dot: 'bg-emerald-500',
          },
          {
            key: 'Low Stock',
            label: 'Low Stock',
            count: statusCounts['Low Stock'],
            dot: 'bg-orange-500',
            alert: statusCounts['Low Stock'] > 0,
          },
          {
            key: 'Expiring Soon',
            label: 'Expiring Soon',
            count: statusCounts['Expiring Soon'],
            dot: 'bg-amber-500',
            alert: statusCounts['Expiring Soon'] > 0,
          },
          {
            key: 'Expired',
            label: 'Expired',
            count: statusCounts.Expired,
            dot: 'bg-rose-600',
            alert: statusCounts.Expired > 0,
          },
          {
            key: 'Out of Stock',
            label: 'Out of Stock',
            count: statusCounts['Out of Stock'],
            dot: 'bg-slate-400',
          },
        ].map((chip) => {
          const isActive = selectedStatus === chip.key
          return (
            <button
              key={chip.key}
              type="button"
              onClick={() => {
                setSelectedStatus(chip.key)
                setCurrentPage(1)
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer border ${
                isActive
                  ? 'bg-dark-blue text-white border-dark-blue shadow-xs'
                  : chip.key === 'Expired' && chip.alert
                    ? 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
                    : chip.key === 'Expiring Soon' && chip.alert
                      ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                      : 'bg-white text-slate-700 border-border-subtle hover:bg-surface/60 hover:text-dark-blue'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${isActive ? 'bg-white' : chip.dot}`} />
              <span>{chip.label}</span>
              <span
                className={`ml-0.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : chip.key === 'Expired' && chip.alert
                      ? 'bg-rose-200/90 text-rose-900 font-bold'
                      : chip.key === 'Expiring Soon' && chip.alert
                        ? 'bg-amber-200/90 text-amber-900 font-bold'
                        : 'bg-surface text-slate-600'
                }`}
              >
                {chip.count}
              </span>
            </button>
          )
        })}
      </div>

      <div className="rounded-2xl border border-border-subtle bg-white p-3 shadow-[0_2px_12px_rgba(38,61,89,0.03)] grid grid-cols-1 sm:grid-cols-2 gap-2.5 xl:flex xl:items-center">

        <div className="relative flex-1 w-full sm:col-span-2">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value)
              setCurrentPage(1)
            }}
            placeholder="Search by product name or brand..."
            className="w-full pl-10 pr-3.5 py-2 text-xs rounded-xl border border-border-subtle bg-surface/30 text-text-primary focus:outline-hidden focus:ring-2 focus:ring-primary/40 focus:bg-white transition-all"
          />
        </div>

        <CustomDropdown
          prefix="Category:"
          icon={<Filter className="h-3.5 w-3.5" />}
          value={selectedCategory}
          onChange={(newVal) => {
            setSelectedCategory(newVal)
            setCurrentPage(1)
          }}
          options={categoryOptions}
          menuWidthClass="min-w-[210px]"
          className="w-full xl:w-auto xl:shrink-0"
        />

        <StatusFilterDropdown
          value={selectedStatus}
          onChange={(newVal) => {
            setSelectedStatus(newVal)
            setCurrentPage(1)
          }}
          counts={statusCounts}
          className="w-full xl:w-auto xl:shrink-0"
        />

        <CustomDropdown
          prefix="Sort:"
          icon={<ArrowUpDown className="h-3.5 w-3.5" />}
          value={sortBy}
          onChange={(newVal) => {
            setSortBy(newVal as SortOption)
            setCurrentPage(1)
          }}
          options={[
            { value: 'urgency', label: 'Urgency (Soonest Runout)' },
            { value: 'name-asc', label: 'Name (A–Z)' },
            { value: 'name-desc', label: 'Name (Z–A)' },
            { value: 'qty-asc', label: 'Remaining Qty (Low to High)' },
            { value: 'qty-desc', label: 'Remaining Qty (High to Low)' },
            { value: 'exp-asc', label: 'Expiration (Earliest First)' },
            { value: 'price-desc', label: 'Price (Highest First)' },
          ]}
          menuWidthClass="min-w-[230px]"
          className="w-full xl:w-auto xl:shrink-0"
        />

        <button
          type="button"
          onClick={handleResetDefaults}
          title="Reset presets"
          className="inline-flex items-center justify-center gap-1 rounded-xl border border-border-subtle bg-white px-2.5 py-2 text-xs font-semibold text-slate-600 hover:bg-surface transition-colors cursor-pointer shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
          <span>Reset</span>
        </button>
      </div>

      <div className="rounded-2xl border border-border-subtle bg-white p-3 sm:p-5 shadow-[0_2px_12px_rgba(38,61,89,0.03)]">
        {isLoading ? (
          <div className="py-14 text-center space-y-4">
            <div className="inline-block h-8 w-8 animate-spin rounded-full border-3 border-solid border-primary border-r-transparent align-[-0.125em]" />
            <p className="text-xs font-semibold text-slate-500">Loading products from database...</p>
          </div>
        ) : paginatedProducts.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface text-slate-400">
              <Package className="h-6 w-6" />
            </div>
            <h4 className="text-sm font-bold text-dark-blue">
              {products.length === 0 ? 'Database inventory is empty' : 'No products found'}
            </h4>
            {products.length > 0 && (
              <>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  No products match your current search, category, or status filter. Try clearing filters or add a new product.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('')
                      setSelectedCategory('All')
                      setSelectedStatus('All')
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-surface px-3 py-1.5 text-xs font-semibold text-dark-blue hover:bg-surface-active cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              </>
            )}
          </div>
        ) : (
          <ProductTableView
            products={paginatedProducts}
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
        )}

        {totalPages > 1 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 mt-4 border-t border-border-subtle text-xs text-slate-600">
            <span>
              Showing {startIndex + 1}–{Math.min(startIndex + pageSize, filteredAndSortedProducts.length)} of {filteredAndSortedProducts.length} products
            </span>
            <div className="inline-flex items-center gap-2 self-end sm:self-auto">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="rounded-lg border border-border-subtle bg-white px-3 py-1.5 font-semibold text-slate-700 shadow-2xs hover:bg-surface disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                Previous
              </button>
              <span className="px-2 font-medium text-slate-600">
                Page {currentPage} of {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="rounded-lg border border-border-subtle bg-white px-3 py-1.5 font-semibold text-slate-700 shadow-2xs hover:bg-surface disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      <ProductFormModal
        key={productToEdit ? productToEdit.id : isFormModalOpen ? 'new-open' : 'closed'}
        isOpen={isFormModalOpen}
        onClose={() => {
          setIsFormModalOpen(false)
          setProductToEdit(null)
        }}
        onSave={handleSaveProduct}
        productToEdit={productToEdit}
      />

      <ProductDetailModal
        key={productToView ? `${productToView.id}_${detailModalTab}` : 'none'}
        product={productToView}
        isOpen={Boolean(productToView)}
        initialTab={detailModalTab}
        onClose={() => setProductToView(null)}
        onEdit={(prod) => {
          setProductToEdit(prod)
          setIsFormModalOpen(true)
        }}
        onDelete={(prod) => setProductToDelete(prod)}
      />

      <ProductActionMenu
        product={actionMenuProduct}
        isOpen={Boolean(actionMenuProduct)}
        onClose={() => setActionMenuProduct(null)}
        onEdit={(prod) => {
          setProductToEdit(prod)
          setIsFormModalOpen(true)
        }}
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

export default MyProducts
