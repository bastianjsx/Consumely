import { useQuery, useQueryClient } from '@tanstack/react-query'
import { loadAndProcessProducts } from '../services/productStorage.ts'
import type { Product } from '../types/product.ts'

export const PRODUCTS_QUERY_KEY = ['products'] as const

export interface ProductsQueryResult {
  products: Product[]
  isLive: boolean
}

export function useProductsQuery() {
  return useQuery<ProductsQueryResult>({
    queryKey: PRODUCTS_QUERY_KEY,
    queryFn: () => loadAndProcessProducts(),
    staleTime: 30 * 1000,
  })
}

export function useInvalidateProducts() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: PRODUCTS_QUERY_KEY })
}
