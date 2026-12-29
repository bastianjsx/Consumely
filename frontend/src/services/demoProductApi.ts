import type { Product, ProductFormData, ProductHistoryLog } from '../types/product.ts'
import { buildDemoData } from './demoData.ts'
import { DEMO_PRODUCTS_STORAGE_KEY, HISTORY_STORAGE_KEY, PRODUCTS_STORAGE_KEY } from './storageKeys.ts'

const readHistory = (): Record<string, ProductHistoryLog[]> => {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_STORAGE_KEY) || '{}')
  } catch {
    return {}
  }
}

const save = (products: Product[]) => {
  localStorage.setItem(DEMO_PRODUCTS_STORAGE_KEY, JSON.stringify(products))
}

const load = (): Product[] => {
  try {
    const stored = JSON.parse(localStorage.getItem(DEMO_PRODUCTS_STORAGE_KEY) || 'null')
    if (Array.isArray(stored)) return stored
  } catch {
    // Unreadable data: fall through and start again from the sample products.
  }
  const { products, history } = buildDemoData()
  localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify({ ...readHistory(), ...history }))
  save(products)
  return products
}

export const resetDemo = () => {
  localStorage.removeItem(DEMO_PRODUCTS_STORAGE_KEY)
  localStorage.removeItem(PRODUCTS_STORAGE_KEY)
  localStorage.removeItem(HISTORY_STORAGE_KEY)
  window.location.assign('/')
}

/** Same interface as the real API, but everything stays in the visitor's browser. */
export const demoProductApi = {
  async getAll(search?: string, category?: string): Promise<Product[]> {
    const term = search?.trim().toLowerCase()
    return load().filter(
      (p) =>
        (!term || `${p.name} ${p.brand ?? ''}`.toLowerCase().includes(term)) &&
        (!category || category === 'All' || p.category === category)
    )
  },

  async getById(id: string): Promise<Product> {
    const product = load().find((p) => p.id === id)
    if (!product) throw new Error('Product not found')
    return product
  },

  async create(data: ProductFormData): Promise<Product> {
    const now = new Date().toISOString()
    const product: Product = { ...data, id: `demo-${crypto.randomUUID()}`, createdAt: now, updatedAt: now }
    save([product, ...load()])

    const log: ProductHistoryLog = {
      id: `${product.id}-created`,
      productId: product.id,
      eventType: 'created',
      title: 'Product Registered',
      description: `Added with ${product.quantity} ${product.unit}.`,
      timestamp: now,
    }
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify({ ...readHistory(), [product.id]: [log] }))
    return product
  },

  async update(id: string, data: Partial<ProductFormData>): Promise<Product> {
    const current = await demoProductApi.getById(id)
    const updated: Product = { ...current, ...data, updatedAt: new Date().toISOString() }
    save(load().map((p) => (p.id === id ? updated : p)))
    return updated
  },

  async delete(id: string): Promise<void> {
    save(load().filter((p) => p.id !== id))
  },
}
