import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import type { Product } from '../types/product.ts'
import {
  emptyStashProduct,
  markProductEmpty,
  restockProduct,
  unboxStashProduct,
  undoMarkProductEmpty,
  undoUnboxStashProduct,
} from '../services/productStorage.ts'
import { useInvalidateProducts } from './useProductsQuery.ts'

export interface UndoSnapshot {
  productId: string
  productName: string
  actionType: 'empty' | 'unbox'
  previousQuantity: number
  previousPacksBought?: number
  previousOpenedDate?: string | null
  previousDailyUsage?: number
}

export function useProductActions() {
  const invalidateProducts = useInvalidateProducts()
  const [undoProductMap, setUndoProductMap] = useState<Record<string, UndoSnapshot>>({})

  const undoProductIds = useMemo(
    () => new Set(Object.keys(undoProductMap)),
    [undoProductMap]
  )

  const restoreSnapshot = async (product: Product, snapshot: UndoSnapshot) => {
    try {
      if (snapshot.actionType === 'unbox') {
        await undoUnboxStashProduct(
          product,
          snapshot.previousQuantity,
          snapshot.previousPacksBought || (product.packsBought || 1) + 1,
          snapshot.previousOpenedDate,
          snapshot.previousDailyUsage
        )
        toast.success(`Returned 1 backup of "${product.name}" back to stash.`)
      } else {
        await undoMarkProductEmpty(
          product,
          snapshot.previousQuantity,
          snapshot.previousDailyUsage || 0
        )
        toast.success(
          `Restored "${product.name}" back to ${snapshot.previousQuantity} ${product.unit}.`
        )
      }

      setUndoProductMap((prev) => {
        const next = { ...prev }
        delete next[product.id]
        return next
      })
      await invalidateProducts()
    } catch (err: unknown) {
      console.error(err)
      toast.error('Failed to undo')
    }
  }

  const handleRestock = async (product: Product) => {
    try {
      await restockProduct(product)
      await invalidateProducts()
      toast.success(`Restocked "${product.name}"! Stock & dates updated.`)
    } catch (err: unknown) {
      console.error(err)
      toast.error('Failed to restock product')
    }
  }

  const handleUnbox = async (product: Product) => {
    try {
      const snapshot: UndoSnapshot = {
        productId: product.id,
        productName: product.name,
        actionType: 'unbox',
        previousQuantity: product.quantity,
        previousPacksBought: product.packsBought || 1,
        previousOpenedDate: product.openedDate,
        previousDailyUsage: product.dailyUsage,
      }
      setUndoProductMap((prev) => ({ ...prev, [product.id]: snapshot }))

      await unboxStashProduct(product)
      await invalidateProducts()
      toast.success(`Unboxed 1 backup of "${product.name}" from stash!`, {
        action: {
          label: 'Undo',
          onClick: () => void restoreSnapshot(product, snapshot),
        },
      })
    } catch (err: unknown) {
      console.error(err)
      toast.error('Failed to unbox backup from stash')
    }
  }

  const handleMarkEmpty = async (product: Product) => {
    try {
      const snapshot: UndoSnapshot = {
        productId: product.id,
        productName: product.name,
        actionType: 'empty',
        previousQuantity: product.quantity,
        previousDailyUsage: product.dailyUsage,
      }
      setUndoProductMap((prev) => ({ ...prev, [product.id]: snapshot }))

      await markProductEmpty(product)
      await invalidateProducts()
      toast.info(`"${product.name}" is now marked as Out of Stock.`, {
        action: {
          label: 'Undo',
          onClick: () => void restoreSnapshot(product, snapshot),
        },
      })
    } catch (err: unknown) {
      console.error(err)
      toast.error('Failed to mark product empty')
    }
  }

  const handleEmptyStash = async (product: Product) => {
    try {
      await emptyStashProduct(product)
      await invalidateProducts()
      toast.info(`Cleared backup stash for "${product.name}".`)
    } catch (err: unknown) {
      console.error(err)
      toast.error('Failed to empty stash')
    }
  }

  const handleUndo = async (product: Product) => {
    const snapshot = undoProductMap[product.id]
    if (!snapshot) return
    await restoreSnapshot(product, snapshot)
  }

  return {
    undoProductMap,
    undoProductIds,
    handleRestock,
    handleUnbox,
    handleMarkEmpty,
    handleEmptyStash,
    handleUndo,
  }
}
