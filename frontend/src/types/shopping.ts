import type { Product } from './product.ts'

export type AutoFilterKey =
  | 'All'
  | 'Out of Stock'
  | 'Low Stock'
  | 'Expired'
  | 'Expiring Soon'
  | '0 Backup'

export type AutoReason = Exclude<AutoFilterKey, 'All'>

export interface AutoShoppingProduct {
  product: Product
  reasons: AutoReason[]
  daysLeft: number
  effectiveDays: number
  depletionDateStr: string
  expiryDateStr: string | null
  daysUntilExpiry: number | null
  stashCount: number
}
