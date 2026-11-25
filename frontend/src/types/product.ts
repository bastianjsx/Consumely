export type ProductCategory = 'Skincare' | 'Haircare' | 'Bodycare' | 'Mouthcare' | 'Vitamins' | 'Other'

export type StockStatus = 'In Stock' | 'Low Stock' | 'Out of Stock'

export type ProductCondition =
  | 'Healthy'
  | 'Low Stock'
  | 'Critical'
  | 'Expiring Soon'
  | 'Expired'
  | 'Out of Stock'

export interface Product {
  id: string
  name: string
  brand?: string
  category: ProductCategory
  quantity: number
  packSize?: number
  unit: string
  purchasePrice: number
  purchaseDate: string 
  expirationDate?: string
  dailyUsage: number
  packsBought?: number
  openedDate?: string
  productImage?: string
  notes?: string
  createdAt: string
  updatedAt: string
}

export type ProductFormData = Omit<Product, 'id' | 'createdAt' | 'updatedAt'>

export type SortOption =
  | 'urgency'
  | 'name-asc'
  | 'name-desc'
  | 'qty-asc'
  | 'qty-desc'
  | 'exp-asc'
  | 'price-desc'

export type ProductHistoryEventType =
  | 'restocked'
  | 'emptied'
  | 'unboxed'
  | 'opened'
  | 'created'
  | 'usage'
  | 'adjustment'
  | 'updated'

export interface ProductHistoryLog {
  id: string
  productId: string
  eventType: ProductHistoryEventType
  title: string
  description: string
  timestamp: string
  quantityChange?: {
    from: number
    to: number
    unit: string
  }
  packsChange?: {
    from: number
    to: number
  }
}
