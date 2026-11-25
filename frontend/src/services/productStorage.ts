import type { Product, ProductFormData, StockStatus, ProductCondition, ProductHistoryLog } from '../types/product.ts'
import { productApi } from './productApi.ts'
import { parseAnyDate } from '../utils/dateUtils.ts'
import { differenceInCalendarDays, addDays, format } from 'date-fns'

const STORAGE_KEY = 'consumely_products_v1'
const HISTORY_STORAGE_KEY = 'consumely_product_history_v1'

const generateSeedProductHistory = (product: Product): ProductHistoryLog[] => {
  const now = new Date()
  const isVitaminC =
    product.name.toLowerCase().includes('vitamin c') ||
    product.name.toLowerCase().includes('enervon')

  if (isVitaminC) {
    const tToday1815 = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 18, 15, 0).toISOString()
    const tToday1814 = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 18, 14, 0).toISOString()
    const tToday1810 = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 18, 10, 0).toISOString()
    const tYesterday = new Date(Date.now() - 86400000).toISOString()
    const tPurchase = product.purchaseDate
      ? new Date(product.purchaseDate).toISOString()
      : new Date(Date.now() - 30 * 86400000).toISOString()

    return [
      {
        id: `seed_1_${product.id}`,
        productId: product.id,
        eventType: 'restocked',
        title: 'Restocked',
        description: 'Replenished active stock with 30 tablets.',
        timestamp: tToday1815,
        quantityChange: { from: 0, to: 30, unit: product.unit || 'tablets' },
        packsChange: { from: 1, to: 1 },
      },
      {
        id: `seed_2_${product.id}`,
        productId: product.id,
        eventType: 'emptied',
        title: 'Marked as Empty',
        description: 'Active bottle marked as depleted.',
        timestamp: tToday1814,
        quantityChange: { from: 90, to: 0, unit: product.unit || 'tablets' },
      },
      {
        id: `seed_3_${product.id}`,
        productId: product.id,
        eventType: 'unboxed',
        title: 'Unboxed from Stash',
        description: 'Transferred one backup pack into active stock.',
        timestamp: tToday1810,
        quantityChange: { from: 60, to: 90, unit: product.unit || 'tablets' },
        packsChange: { from: 2, to: 1 },
      },
      {
        id: `seed_4_${product.id}`,
        productId: product.id,
        eventType: 'usage',
        title: 'Usage',
        description: 'Daily consumption logged (2 tablets).',
        timestamp: tYesterday,
        quantityChange: { from: 62, to: 60, unit: product.unit || 'tablets' },
      },
      {
        id: `seed_5_${product.id}`,
        productId: product.id,
        eventType: 'updated',
        title: 'Product Registered',
        description: `Initial purchase registered with ${product.quantity} ${product.unit}.`,
        timestamp: tPurchase,
      },
    ]
  }

  const logs: ProductHistoryLog[] = []
  const purchaseIso = product.purchaseDate
    ? new Date(product.purchaseDate).toISOString()
    : new Date(Date.now() - 25 * 86400000).toISOString()

  if ((product.packsBought || 1) > 1) {
    logs.push({
      id: `seed_unbox_${product.id}`,
      productId: product.id,
      eventType: 'unboxed',
      title: 'Unboxed from Stash',
      description: 'Transferred one backup pack into active stock.',
      timestamp: new Date(Date.now() - 3 * 86400000).toISOString(),
      quantityChange: {
        from: Math.max(0, product.quantity - (product.packSize || 30)),
        to: product.quantity,
        unit: product.unit,
      },
      packsChange: {
        from: (product.packsBought || 1) + 1,
        to: product.packsBought || 1,
      },
    })
  }

  if (product.quantity <= 0) {
    logs.push({
      id: `seed_empty_${product.id}`,
      productId: product.id,
      eventType: 'emptied',
      title: 'Marked as Empty',
      description: 'Active bottle marked as depleted.',
      timestamp: new Date(Date.now() - 86400000).toISOString(),
      quantityChange: {
        from: product.packSize || 30,
        to: 0,
        unit: product.unit,
      },
    })
  } else {
    logs.push({
      id: `seed_restock_${product.id}`,
      productId: product.id,
      eventType: 'restocked',
      title: 'Restocked',
      description: `Replenished active stock with ${product.packSize || product.quantity} ${product.unit}.`,
      timestamp: new Date(Date.now() - 12 * 86400000).toISOString(),
      quantityChange: {
        from: 0,
        to: product.packSize || product.quantity,
        unit: product.unit,
      },
      packsChange: {
        from: 1,
        to: product.packsBought || 1,
      },
    })
  }

  logs.push({
    id: `seed_reg_${product.id}`,
    productId: product.id,
    eventType: 'updated',
    title: 'Product Registered',
    description: `Initial purchase registered with ${product.quantity} ${product.unit}.`,
    timestamp: purchaseIso,
  })

  return logs
}

export const getProductHistory = (productId: string, product?: Product): ProductHistoryLog[] => {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY)
    const allHistory: Record<string, ProductHistoryLog[]> = raw ? JSON.parse(raw) : {}
    if (allHistory[productId] !== undefined) {
      return allHistory[productId]
    }

    if (product) {
      const generated = generateSeedProductHistory(product)
      if (generated.length > 0) {
        allHistory[productId] = generated
        try {
          localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(allHistory))
        } catch {
        }
        return generated
      }
    }

    return []
  } catch (err) {
    console.error('Error reading product history:', err)
    return []
  }
}

export const deleteProductHistoryLog = (productId: string, logId: string): void => {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY)
    const allHistory: Record<string, ProductHistoryLog[]> = raw ? JSON.parse(raw) : {}
    const logs = allHistory[productId] || []
    allHistory[productId] = logs.filter((log) => log.id !== logId)
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(allHistory))
    window.dispatchEvent(new CustomEvent('consumely_history_updated', { detail: { productId, logId } }))
  } catch (err) {
    console.error('Error deleting product history log:', err)
  }
}

export const clearProductHistory = (productId: string): void => {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY)
    const allHistory: Record<string, ProductHistoryLog[]> = raw ? JSON.parse(raw) : {}
    allHistory[productId] = []
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(allHistory))
    window.dispatchEvent(new CustomEvent('consumely_history_updated', { detail: { productId } }))
  } catch (err) {
    console.error('Error clearing product history:', err)
  }
}

export const addProductHistoryLog = (
  productId: string,
  entry: Omit<ProductHistoryLog, 'id' | 'productId' | 'timestamp'> & { timestamp?: string }
): ProductHistoryLog => {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY)
    const allHistory: Record<string, ProductHistoryLog[]> = raw ? JSON.parse(raw) : {}
    const productLogs = allHistory[productId] || []

    const newLog: ProductHistoryLog = {
      id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      productId,
      timestamp: entry.timestamp || new Date().toISOString(),
      eventType: entry.eventType,
      title: entry.title,
      description: entry.description,
      quantityChange: entry.quantityChange,
      packsChange: entry.packsChange,
    }

    allHistory[productId] = [newLog, ...productLogs]
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(allHistory))
    window.dispatchEvent(new CustomEvent('consumely_history_updated', { detail: { productId } }))
    return newLog
  } catch (err) {
    console.error('Error saving product history log:', err)
    return {
      id: `log_${Date.now()}`,
      productId,
      timestamp: new Date().toISOString(),
      ...entry,
    }
  }
}

export const initialMockProducts: Product[] = []

export interface ProductDepletion {
  daysLeft: number
  isAdaptive: boolean
  lifespanDays: number
  lifespanDisplay: string
  stashCount: number
  needsPurchase: boolean
  estimatedCost: number
  runoutDate: Date
}

export const isProductExpired = (product: Product, referenceNowMs = Date.now()): boolean => {
  if (!product.expirationDate) return false
  const expDate = parseAnyDate(product.expirationDate)
  if (!expDate) return false
  return expDate.getTime() < referenceNowMs
}

export const isProductExpiringSoon = (product: Product, referenceNowMs = Date.now()): boolean => {
  if (!product.expirationDate) return false
  const expDate = parseAnyDate(product.expirationDate)
  if (!expDate) return false
  const diffDays = differenceInCalendarDays(expDate, new Date(referenceNowMs))
  return diffDays >= 0 && diffDays <= 30
}

export const getCalculatedRemaining = (product: Product, referenceNowMs = Date.now()): number => {
  if (product.quantity <= 0) return 0

  const recordDateStr =
    product.updatedAt || product.createdAt || product.openedDate || product.purchaseDate
  if (!recordDateStr) return product.quantity

  const recordDate = parseAnyDate(recordDateStr)
  if (!recordDate) return product.quantity

  const daysElapsed = Math.max(0, differenceInCalendarDays(new Date(referenceNowMs), recordDate))
  if (daysElapsed <= 0) return product.quantity

  let pace = product.dailyUsage
  if (!pace || pace <= 0) {
    const pack = product.packSize && product.packSize > 0 ? product.packSize : product.quantity
    pace = pack > 0 ? pack / 60 : 0
  }

  if (pace <= 0) return product.quantity

  const depleted = daysElapsed * pace
  const remaining = Math.max(0, product.quantity - depleted)

  const isDiscreteUnit = ['tablet', 'capsule', 'pcs', 'piece', 'sachet'].includes(
    (product.unit || '').toLowerCase()
  )
  if (isDiscreteUnit) {
    return Math.floor(remaining)
  }
  return Number(remaining.toFixed(1))
}

export const applyDailyDepletion = (products: Product[], referenceNowMs = Date.now()): Product[] => {
  let hasChanges = false
  const nowIso = new Date(referenceNowMs).toISOString()

  const updated = products.map((p) => {
    const calculated = getCalculatedRemaining(p, referenceNowMs)
    if (calculated !== p.quantity) {
      hasChanges = true
      void productApi.update(p.id, { quantity: calculated })
      return {
        ...p,
        quantity: calculated,
        updatedAt: nowIso,
      }
    }
    return p
  })

  if (hasChanges) {
    saveStoredProducts(updated)
  }

  return updated
}

export const getProductDepletion = (product: Product, referenceNowMs = Date.now()): ProductDepletion => {
  const packs = product.packsBought && product.packsBought > 0 ? product.packsBought : 1
  const stashCount = Math.max(0, packs - 1)
  const isAdaptive = !product.dailyUsage || product.dailyUsage <= 0
  const remaining = getCalculatedRemaining(product, referenceNowMs)

  if (!isAdaptive) {
    const packSize = product.packSize || product.quantity
    let usage = product.dailyUsage
    if (packSize > 1 && usage >= packSize) {
      usage = product.unit === 'tablet' || product.unit === 'capsule'
        ? 1
        : Number((packSize / 30).toFixed(2))
    }

    const daysLeft = remaining > 0 && usage > 0 ? Math.max(0, Math.floor(remaining / usage)) : 0
    const lifespanDays = Math.max(1, Math.round(packSize / usage))
    const needsPurchase = stashCount === 0
    const estimatedCost = needsPurchase ? product.purchasePrice : 0
    const runoutDate = addDays(new Date(referenceNowMs), daysLeft)

    return {
      daysLeft,
      isAdaptive: false,
      lifespanDays,
      lifespanDisplay: `${lifespanDays} days`,
      stashCount,
      needsPurchase,
      estimatedCost,
      runoutDate,
    }
  }

  let daysInUse = 0
  if (product.openedDate || product.purchaseDate) {
    const refDate = parseAnyDate(product.openedDate || product.purchaseDate)
    if (refDate && refDate.getTime() <= referenceNowMs) {
      daysInUse = Math.max(0, differenceInCalendarDays(new Date(referenceNowMs), refDate))
    }
  }

  const defaultLifespan = 60
  const daysLeft = remaining <= 0
    ? 0
    : (daysInUse > 0 && daysInUse < defaultLifespan ? defaultLifespan - daysInUse : 30)
  const needsPurchase = stashCount === 0
  const estimatedCost = needsPurchase ? product.purchasePrice : 0
  const runoutDate = addDays(new Date(referenceNowMs), daysLeft)

  return {
    daysLeft,
    isAdaptive: true,
    lifespanDays: defaultLifespan,
    lifespanDisplay: 'Estimating... (Default 60d)',
    stashCount,
    needsPurchase,
    estimatedCost,
    runoutDate,
  }
}

const getLowStockThreshold = (lifespanDays: number): number => {
  if (lifespanDays <= 7) return 2
  if (lifespanDays <= 14) return 3
  if (lifespanDays <= 21) return 5
  if (lifespanDays <= 30) return 7
  if (lifespanDays <= 60) return 10
  return 14
}

export const getDaysUntilDepletion = (product: Product): number | null => {
  if (!product.dailyUsage || product.dailyUsage <= 0) return null
  const remaining = getCalculatedRemaining(product)
  return Math.max(0, Math.floor(remaining / product.dailyUsage))
}

export const getStockStatus = (product: Product): StockStatus => {
  const remaining = getCalculatedRemaining(product)
  if (remaining <= 0) {
    return 'Out of Stock'
  }
  const depletion = getProductDepletion(product)
  const packSize = product.packSize || remaining
  if (packSize > 0 && remaining / packSize > 0.5) {
    return 'In Stock'
  }
  const threshold = getLowStockThreshold(depletion.lifespanDays)
  if (depletion.daysLeft <= threshold) {
    return 'Low Stock'
  }
  return 'In Stock'
}

export const getProductConditions = (
  product: Product,
  referenceNowMs = Date.now()
): ProductCondition[] => {
  const conditions: ProductCondition[] = []
  const remaining = getCalculatedRemaining(product, referenceNowMs)
  const backups = Math.max(0, (product.packsBought || 1) - 1)

  if (isProductExpired(product, referenceNowMs)) {
    conditions.push('Expired')
  } else if (isProductExpiringSoon(product, referenceNowMs)) {
    conditions.push('Expiring Soon')
  }

  if (remaining <= 0) {
    if (backups <= 0) {
      conditions.push('Out of Stock')
    }
  } else {
    const depletion = getProductDepletion(product, referenceNowMs)
    const packSize = product.packSize && product.packSize > 0 ? product.packSize : remaining
    const percentRemaining = packSize > 0 ? (remaining / packSize) * 100 : 100
    const threshold = getLowStockThreshold(depletion.lifespanDays)

    if (depletion.daysLeft <= 7 || percentRemaining <= 10) {
      conditions.push('Critical')
    }
    else if (
      depletion.daysLeft <= threshold ||
      percentRemaining <= 25 ||
      (packSize >= 5 && remaining <= 2)
    ) {
      conditions.push('Low Stock')
    }
  }

  if (conditions.length === 0) {
    conditions.push('Healthy')
  }

  return conditions
}

export const getStoredProducts = (): Product[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return []
    }
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      return applyDailyDepletion(parsed)
    }
    return []
  } catch (err) {
    console.error('Error loading products from localStorage:', err)
    return []
  }
}

export const saveStoredProducts = (products: Product[]): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(products))
    window.dispatchEvent(new CustomEvent('consumely_products_updated'))
  } catch (err) {
    console.error('Error saving products to localStorage:', err)
  }
}

export const addStoredProduct = (formData: ProductFormData): Product => {
  const current = getStoredProducts()
  const now = new Date().toISOString()
  const newProduct: Product = {
    ...formData,
    id: `prod-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    createdAt: now,
    updatedAt: now,
  }
  const updated = [newProduct, ...current]
  saveStoredProducts(updated)
  return newProduct
}

export const updateStoredProduct = (
  id: string,
  formData: Partial<ProductFormData>
): Product => {
  const current = getStoredProducts()
  const now = new Date().toISOString()
  let updatedProduct: Product | undefined

  const updated = current.map((p) => {
    if (p.id === id) {
      updatedProduct = {
        ...p,
        ...formData,
        updatedAt: now,
      }
      return updatedProduct
    }
    return p
  })

  if (!updatedProduct) {
    const fallback: Product = {
      id,
      name: formData.name || 'Product',
      category: formData.category || 'Other',
      quantity: formData.quantity ?? 1,
      unit: formData.unit || 'unit',
      purchasePrice: formData.purchasePrice ?? 0,
      purchaseDate: formData.purchaseDate || new Date().toISOString().split('T')[0],
      createdAt: now,
      updatedAt: now,
      ...formData,
    } as Product
    saveStoredProducts([fallback, ...current])
    return fallback
  }

  saveStoredProducts(updated)
  return updatedProduct
}

const computeRolledExpirationDate = (product: Product): string | undefined => {
  if (!product.expirationDate) return undefined

  let shelfLifeDays = 365
  if (product.purchaseDate) {
    const pDate = parseAnyDate(product.purchaseDate)
    const eDate = parseAnyDate(product.expirationDate)
    if (pDate && eDate) {
      const origDiff = differenceInCalendarDays(eDate, pDate)
      if (origDiff > 30) {
        shelfLifeDays = origDiff
      }
    }
  }

  return format(addDays(new Date(), shelfLifeDays), 'yyyy-MM-dd')
}

export const restockProduct = async (
  product: Product,
  packCount = 1
): Promise<Product> => {
  const safePackCount = Math.max(1, Math.floor(packCount))
  const packSize = product.packSize && product.packSize > 0
    ? product.packSize
    : (product.quantity > 0 ? product.quantity : 1)
  const today = format(new Date(), 'yyyy-MM-dd')

  const currentRemaining = getCalculatedRemaining(product)
  const conditions = getProductConditions(product)
  const shouldReplenishActive =
    currentRemaining <= 0 ||
    conditions.includes('Out of Stock') ||
    conditions.includes('Low Stock') ||
    conditions.includes('Critical')

  const currentPacks = product.packsBought && product.packsBought > 0 ? product.packsBought : 1
  const newPacksBought = shouldReplenishActive
    ? currentPacks + (safePackCount - 1)
    : currentPacks + safePackCount
  const newQuantity = shouldReplenishActive ? packSize : product.quantity

  const newExpirationDate = computeRolledExpirationDate(product)

  let dailyUsage = product.dailyUsage
  if (packSize > 1 && dailyUsage && dailyUsage >= packSize) {
    dailyUsage = product.unit === 'tablet' || product.unit === 'capsule'
      ? 1
      : Number((packSize / 30).toFixed(2))
  }

  const updateData: Partial<ProductFormData> = {
    quantity: newQuantity,
    packSize,
    packsBought: newPacksBought,
    purchaseDate: today,
    openedDate: shouldReplenishActive ? today : product.openedDate,
    expirationDate: newExpirationDate,
    dailyUsage,
  }

  try {
    await productApi.update(product.id, updateData)
  } catch (err) {
    console.warn('API update failed, saving offline locally', err)
  }

  const backupAdded = shouldReplenishActive ? safePackCount - 1 : safePackCount
  addProductHistoryLog(product.id, {
    eventType: 'restocked',
    title: 'Restocked',
    description: shouldReplenishActive
      ? backupAdded > 0
        ? `Replenished active stock (${packSize} ${product.unit}) and added ${backupAdded} backup ${backupAdded === 1 ? 'pack' : 'packs'}.`
        : `Replenished active stock with ${packSize} ${product.unit}.`
      : `Added ${backupAdded} backup ${backupAdded === 1 ? 'pack' : 'packs'} (${packSize} ${product.unit}) to backup stash.`,
    ...(shouldReplenishActive
      ? {
          quantityChange: {
            from: currentRemaining,
            to: packSize,
            unit: product.unit,
          },
        }
      : {
          packsChange: {
            from: currentPacks,
            to: newPacksBought,
          },
        }),
  })

  return updateStoredProduct(product.id, updateData)
}

export const unboxStashProduct = async (product: Product): Promise<Product> => {
  const packSize = product.packSize && product.packSize > 0
    ? product.packSize
    : (product.quantity > 0 ? product.quantity : 1)
  const currentPacks = product.packsBought || 1
  const newPacks = Math.max(1, currentPacks - 1)
  const today = format(new Date(), 'yyyy-MM-dd')

  const currentRemaining = getCalculatedRemaining(product)
  const isDiscreteUnit = ['tablet', 'capsule', 'pcs', 'piece', 'sachet'].includes(
    (product.unit || '').toLowerCase()
  )
  const rawQuantity = currentRemaining + packSize
  const newQuantity = isDiscreteUnit ? Math.round(rawQuantity) : Number(rawQuantity.toFixed(2))

  const newExpirationDate = computeRolledExpirationDate(product)

  let dailyUsage = product.dailyUsage
  if (packSize > 1 && dailyUsage && dailyUsage >= packSize) {
    dailyUsage = product.unit === 'tablet' || product.unit === 'capsule'
      ? 1
      : Number((packSize / 30).toFixed(2))
  }

  const updateData: Partial<ProductFormData> = {
    quantity: newQuantity,
    packSize,
    packsBought: newPacks,
    purchaseDate: today,
    openedDate: today,
    expirationDate: newExpirationDate,
    dailyUsage,
  }

  try {
    await productApi.update(product.id, updateData)
  } catch (err) {
    console.warn('API update failed, saving offline locally', err)
  }

  addProductHistoryLog(product.id, {
    eventType: 'unboxed',
    title: 'Unboxed from Stash',
    description: 'Transferred one backup pack into active stock.',
    quantityChange: {
      from: currentRemaining,
      to: newQuantity,
      unit: product.unit,
    },
    packsChange: {
      from: currentPacks,
      to: newPacks,
    },
  })

  return updateStoredProduct(product.id, updateData)
}

export const emptyStashProduct = async (product: Product): Promise<Product> => {
  const currentPacks = product.packsBought || 1
  const stashCount = Math.max(0, currentPacks - 1)
  const updateData: Partial<ProductFormData> = {
    packsBought: 1,
  }

  try {
    await productApi.update(product.id, updateData)
  } catch (err) {
    console.warn('API update failed, saving offline locally', err)
  }

  addProductHistoryLog(product.id, {
    eventType: 'adjustment',
    title: 'Emptied Stash',
    description: `Cleared backup stash (${stashCount} backup package${stashCount > 1 ? 's' : ''} removed). Active stock remains at ${product.quantity} ${product.unit}.`,
    packsChange: {
      from: currentPacks,
      to: 1,
    },
  })

  return updateStoredProduct(product.id, updateData)
}

export const markProductEmpty = async (product: Product): Promise<Product> => {
  const packSize = product.packSize && product.packSize > 0
    ? product.packSize
    : (product.quantity > 0 ? product.quantity : 1)

  let daysInUse = 0
  const refDateStr = product.openedDate || product.purchaseDate
  if (refDateStr) {
    const refTime = new Date(refDateStr).getTime()
    if (!isNaN(refTime)) {
      daysInUse = Math.max(0, Math.floor((Date.now() - refTime) / 86400000))
    }
  }

  let calibratedUsage = product.dailyUsage
  if (daysInUse >= 7) {
    calibratedUsage = Number((packSize / daysInUse).toFixed(2))
  } else if (!product.dailyUsage || (packSize > 1 && product.dailyUsage >= packSize)) {
    calibratedUsage = product.unit === 'tablet' || product.unit === 'capsule'
      ? 1
      : Number((packSize / 30).toFixed(2))
  }

  const updateData: Partial<ProductFormData> = {
    quantity: 0,
    dailyUsage: calibratedUsage,
  }

  try {
    await productApi.update(product.id, updateData)
  } catch (err) {
    console.warn('API update failed, saving offline locally', err)
  }

  addProductHistoryLog(product.id, {
    eventType: 'emptied',
    title: 'Marked as Empty',
    description: 'Active bottle marked as depleted.',
    quantityChange: {
      from: product.quantity,
      to: 0,
      unit: product.unit,
    },
  })

  return updateStoredProduct(product.id, updateData)
}

export const undoMarkProductEmpty = async (
  product: Product,
  previousQuantity: number,
  previousDailyUsage: number
): Promise<Product> => {
  const updateData: Partial<ProductFormData> = {
    quantity: previousQuantity,
    dailyUsage: previousDailyUsage,
  }

  try {
    await productApi.update(product.id, updateData)
  } catch (err) {
    console.warn('API update failed, saving offline locally', err)
  }

  addProductHistoryLog(product.id, {
    eventType: 'adjustment',
    title: 'Undo: Restored Stock',
    description: `Restored active stock to ${previousQuantity} ${product.unit}.`,
    quantityChange: {
      from: 0,
      to: previousQuantity,
      unit: product.unit,
    },
  })

  return updateStoredProduct(product.id, updateData)
}

export const undoUnboxStashProduct = async (
  product: Product,
  previousQuantity: number,
  previousPacksBought: number,
  previousOpenedDate?: string | null,
  previousDailyUsage?: number | null
): Promise<Product> => {
  const updateData: Partial<ProductFormData> = {
    quantity: previousQuantity,
    packsBought: previousPacksBought,
    openedDate: previousOpenedDate || undefined,
    dailyUsage: previousDailyUsage != null ? previousDailyUsage : product.dailyUsage,
  }

  try {
    await productApi.update(product.id, updateData)
  } catch (err) {
    console.warn('API update failed, saving offline locally', err)
  }

  addProductHistoryLog(product.id, {
    eventType: 'adjustment',
    title: 'Undo: Restored to Stash',
    description: 'Returned 1 backup pack to stash.',
    quantityChange: {
      from: product.quantity,
      to: previousQuantity,
      unit: product.unit,
    },
    packsChange: {
      from: product.packsBought || 1,
      to: previousPacksBought,
    },
  })

  return updateStoredProduct(product.id, updateData)
}

export const deleteStoredProduct = (id: string): void => {
  const current = getStoredProducts()
  const updated = current.filter((p) => p.id !== id)
  saveStoredProducts(updated)

  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY)
    if (raw) {
      const allHistory = JSON.parse(raw)
      delete allHistory[id]
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(allHistory))
    }
  } catch (err) {
    console.error('Error cleaning up product history on delete:', err)
  }
}

export const resetStoredProductsToDefault = (): Product[] => {
  saveStoredProducts(initialMockProducts)
  return initialMockProducts
}

export const loadAndProcessProducts = async (): Promise<{ products: Product[]; isLive: boolean }> => {
  try {
    const data = await productApi.getAll()
    data.forEach((p) => {
      const packSize = p.packSize || p.quantity
      if (packSize > 1 && p.dailyUsage && p.dailyUsage >= packSize) {
        const healedUsage = p.unit === 'tablet' || p.unit === 'capsule' ? 1 : Number((packSize / 30).toFixed(2))
        void productApi.update(p.id, { dailyUsage: healedUsage })
        p.dailyUsage = healedUsage
      }
    })
    const depletedData = applyDailyDepletion(data)
    saveStoredProducts(depletedData)
    return { products: depletedData, isLive: true }
  } catch (err) {
    console.warn('Backend API unavailable, falling back to local cache:', err)
    const cached = getStoredProducts()
    return { products: cached, isLive: false }
  }
}
