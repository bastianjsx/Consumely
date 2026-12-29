import type { Product, ProductCategory, ProductFormData } from '../types/product.ts'
import { demoProductApi } from './demoProductApi.ts'
import { isDemoMode } from './demoMode.ts'
import { supabase } from './supabaseClient.ts'

const BACKEND_URL = (
  (import.meta.env.VITE_BACKEND_URL as string | undefined) || 'http://localhost:8080'
).replace(/\/+$/, '')

const API_BASE_URL = `${BACKEND_URL}/api/v1/products`

const getHeaders = async (extraHeaders: Record<string, string> = {}): Promise<Record<string, string>> => {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...extraHeaders,
  }
  try {
    const { data } = await supabase.auth.getSession()
    if (data.session?.access_token) {
      headers['Authorization'] = `Bearer ${data.session.access_token}`
    }
  } catch (err) {
    console.debug('Failed to attach Supabase session token to API request:', err)
  }
  return headers
}

interface BackendProductPayload {
  id: string
  name: string
  brand?: string | null
  category: string
  quantity: number | string
  packSize?: number | string | null
  unit: string
  purchasePrice: number | string
  purchaseDate: string
  expirationDate?: string | null
  dailyUsage?: number | string | null
  packsBought?: number | null
  openedDate?: string | null
  productImage?: string | null
  notes?: string | null
  createdAt?: string | null
  updatedAt?: string | null
}

const mapBackendToProduct = (item: BackendProductPayload): Product => {
  const validCategories: ProductCategory[] = ['Skincare', 'Haircare', 'Bodycare', 'Mouthcare', 'Vitamins', 'Other']
  let category: ProductCategory = 'Other'
  if (item.category === 'Toiletries') {
    category = 'Bodycare'
  } else if (validCategories.includes(item.category as ProductCategory)) {
    category = item.category as ProductCategory
  }

  let packSize =
    item.packSize != null && item.packSize !== ''
      ? Number(item.packSize)
      : Number(item.quantity) || 0
  let cleanNotes = item.notes || ''

  if (item.notes && item.notes.includes('[packSize:')) {
    const match = item.notes.match(/\[packSize:([0-9.]+)\]/)
    if (match && match[1]) {
      if (item.packSize == null) {
        packSize = parseFloat(match[1]) || packSize
      }
      cleanNotes = cleanNotes.replace(/\[packSize:[0-9.]+\]\s*/, '').trim()
    }
  }

  return {
    id: String(item.id),
    name: item.name || '',
    brand: item.brand || undefined,
    category,
    quantity: Number(item.quantity) || 0,
    packSize,
    unit: item.unit || 'ml',
    purchasePrice: Number(item.purchasePrice) || 0,
    purchaseDate: item.purchaseDate || new Date().toISOString().split('T')[0],
    expirationDate: item.expirationDate || undefined,
    dailyUsage: item.dailyUsage != null ? Number(item.dailyUsage) : 0,
    packsBought: item.packsBought ? Number(item.packsBought) : 1,
    openedDate: item.openedDate || undefined,
    productImage: item.productImage || '',
    notes: cleanNotes,
    createdAt: item.createdAt || new Date().toISOString(),
    updatedAt: item.updatedAt || new Date().toISOString(),
  }
}

const handleResponse = async <T>(response: Response): Promise<T> => {
  if (!response.ok) {
    let errorMessage = `HTTP error ${response.status}: ${response.statusText}`
    try {
      const errorJson = await response.json()
      if (errorJson && typeof errorJson.message === 'string') {
        errorMessage = errorJson.message
      } else if (errorJson && typeof errorJson.error === 'string') {
        errorMessage = errorJson.error
      }
    } catch {

    }
    throw new Error(errorMessage)
  }
  if (response.status === 204) {
    return undefined as unknown as T
  }
  return response.json() as Promise<T>
}

const liveProductApi = {

  async getAll(search?: string, category?: string): Promise<Product[]> {
    const params = new URLSearchParams()
    if (search && search.trim()) {
      params.append('search', search.trim())
    }
    if (category && category !== 'All') {
      params.append('category', category)
    }

    const queryString = params.toString() ? `?${params.toString()}` : ''
    const response = await fetch(`${API_BASE_URL}${queryString}`, {
      method: 'GET',
      credentials: 'include',
      headers: await getHeaders(),
    })

    const data = await handleResponse<BackendProductPayload[]>(response)
    return Array.isArray(data) ? data.map(mapBackendToProduct) : []
  },

  async getById(id: string): Promise<Product> {
    const response = await fetch(`${API_BASE_URL}/${id}`, {
      method: 'GET',
      credentials: 'include',
      headers: await getHeaders(),
    })
    const data = await handleResponse<BackendProductPayload>(response)
    return mapBackendToProduct(data)
  },

  async create(productData: ProductFormData): Promise<Product> {
    const rawNotes = productData.notes?.trim() || ''

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      credentials: 'include',
      headers: await getHeaders({
        'Content-Type': 'application/json',
      }),
      body: JSON.stringify({
        name: productData.name.trim(),
        brand: productData.brand?.trim() || null,
        category: productData.category,
        quantity: Number(productData.quantity),
        packSize: productData.packSize != null ? Number(productData.packSize) : Number(productData.quantity),
        unit: productData.unit.trim(),
        purchasePrice: Number(productData.purchasePrice),
        purchaseDate: productData.purchaseDate,
        expirationDate: productData.expirationDate || null,
        dailyUsage: Number(productData.dailyUsage) || 0,
        packsBought: Number(productData.packsBought) || 1,
        openedDate: productData.openedDate || null,
        productImage: productData.productImage?.trim() || null,
        notes: rawNotes || null,
      }),
    })

    const created = await handleResponse<BackendProductPayload>(response)
    return mapBackendToProduct(created)
  },

  async update(id: string, productData: Partial<ProductFormData>): Promise<Product> {
    const payload: Record<string, unknown> = {}
    if (productData.name !== undefined) payload.name = productData.name.trim()
    if (productData.brand !== undefined) payload.brand = productData.brand?.trim() || null
    if (productData.category !== undefined) payload.category = productData.category
    if (productData.quantity !== undefined) payload.quantity = Number(productData.quantity)
    if (productData.packSize !== undefined) payload.packSize = Number(productData.packSize)
    if (productData.unit !== undefined) payload.unit = productData.unit.trim()
    if (productData.purchasePrice !== undefined) payload.purchasePrice = Number(productData.purchasePrice)
    if (productData.purchaseDate !== undefined) payload.purchaseDate = productData.purchaseDate
    if (productData.expirationDate !== undefined) payload.expirationDate = productData.expirationDate || null
    if (productData.dailyUsage !== undefined) payload.dailyUsage = Number(productData.dailyUsage)
    if (productData.packsBought !== undefined) payload.packsBought = Number(productData.packsBought)
    if (productData.openedDate !== undefined) payload.openedDate = productData.openedDate || null
    if (productData.productImage !== undefined) payload.productImage = productData.productImage?.trim() || null
    if (productData.notes !== undefined) payload.notes = productData.notes?.trim() || null

    const response = await fetch(`${API_BASE_URL}/${id}`, {
      method: 'PUT',
      credentials: 'include',
      headers: await getHeaders({
        'Content-Type': 'application/json',
      }),
      body: JSON.stringify(payload),
    })

    const updated = await handleResponse<BackendProductPayload>(response)
    return mapBackendToProduct(updated)
  },

  async delete(id: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/${id}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: await getHeaders(),
    })
    await handleResponse<void>(response)
  },
}

export const productApi = isDemoMode ? demoProductApi : liveProductApi
