import React, { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { useProductsQuery, useInvalidateProducts } from '../hooks/useProductsQuery.ts'
import { restockProduct } from '../services/productStorage.ts'
import { getRestockAlerts } from '../utils/restockAlerts.ts'
import { ShoppingListView } from '../components/shopping/ShoppingListView.tsx'

export const ShoppingList: React.FC = () => {
  const { data, isLoading } = useProductsQuery()
  const invalidateProducts = useInvalidateProducts()
  const products = useMemo(() => data?.products ?? [], [data?.products])

  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set())
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const [isConfirming, setIsConfirming] = useState(false)
  const [currentTime] = useState<number>(() => Date.now())

  const autoItems = useMemo(
    () => getRestockAlerts(products, currentTime),
    [products, currentTime]
  )

  const handleQuantityChange = (productId: string, quantity: number) => {
    setQuantities((prev) => ({
      ...prev,
      [productId]: Math.max(1, quantity),
    }))
  }

  const handleToggleSelect = (productId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(productId)) {
        next.delete(productId)
      } else {
        next.add(productId)
      }
      return next
    })
  }

  const handleSelectAll = (productIds: string[]) => {
    setSelectedIds(new Set(productIds))
  }

  const handleClearSelection = () => {
    setSelectedIds(new Set())
  }

  const handleConfirmRestock = async () => {
    const selectedProducts = autoItems
      .filter((item) => selectedIds.has(item.product.id))
      .map((item) => item.product)

    if (selectedProducts.length === 0 || isConfirming) return
    setIsConfirming(true)

    try {
      let totalPacks = 0
      for (const product of selectedProducts) {
        const qty = Math.max(1, quantities[product.id] ?? 1)
        totalPacks += qty
        await restockProduct(product, qty)
      }

      setSelectedIds(new Set())
      setQuantities((prev) => {
        const next = { ...prev }
        selectedProducts.forEach((p) => {
          delete next[p.id]
        })
        return next
      })

      await invalidateProducts()
      toast.success(
        `Restocked ${totalPacks} ${totalPacks === 1 ? 'pack' : 'packs'} across ${
          selectedProducts.length
        } ${selectedProducts.length === 1 ? 'item' : 'items'}!`
      )
    } catch (err: unknown) {
      console.error(err)
      toast.error('Failed to restock selected items')
    } finally {
      setIsConfirming(false)
    }
  }

  return (
    <div className="space-y-5">
      <ShoppingListView
        items={autoItems}
        isLoading={isLoading}
        isConfirming={isConfirming}
        selectedIds={selectedIds}
        quantities={quantities}
        onQuantityChange={handleQuantityChange}
        onToggleSelect={handleToggleSelect}
        onSelectAll={handleSelectAll}
        onClearSelection={handleClearSelection}
        onConfirmRestock={handleConfirmRestock}
      />
    </div>
  )
}

export default ShoppingList
