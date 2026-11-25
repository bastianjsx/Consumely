import type { Product } from '../types/product.ts'

export const formatRupiah = (amount: number): string => {
  const safeAmount = Number.isFinite(amount) ? Math.round(amount) : 0
  return `Rp ${safeAmount.toLocaleString('id-ID')}`
}

export const getBackupCount = (product: Pick<Product, 'packsBought'>): number => {
  return Math.max(0, (Number(product.packsBought) || 1) - 1)
}
