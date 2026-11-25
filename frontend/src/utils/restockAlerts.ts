import { differenceInCalendarDays } from 'date-fns'
import type { Product } from '../types/product.ts'
import {
  getProductConditions,
  getProductDepletion,
  isProductExpired,
  isProductExpiringSoon,
} from '../services/productStorage.ts'
import { formatDateDisplay, parseAnyDate } from './dateUtils.ts'
import { getBackupCount } from './formatters.ts'
import type { AutoReason, AutoShoppingProduct } from '../types/shopping.ts'

export const getRestockAlerts = (
  products: Product[],
  referenceNowMs = Date.now()
): AutoShoppingProduct[] => {
  const result: AutoShoppingProduct[] = []
  const nowDate = new Date(referenceNowMs)

  products.forEach((product) => {
    const conditions = getProductConditions(product, referenceNowMs)
    const depletion = getProductDepletion(product, referenceNowMs)
    const backups = getBackupCount(product)
    const expired = isProductExpired(product, referenceNowMs)
    const expiringSoon = isProductExpiringSoon(product, referenceNowMs)
    const isOut = conditions.includes('Out of Stock')
    const isLow = conditions.includes('Low Stock') || conditions.includes('Critical')

    const reasons: AutoReason[] = []
    if (isOut) reasons.push('Out of Stock')
    if (isLow) reasons.push('Low Stock')
    if (expired) reasons.push('Expired')
    if (expiringSoon) reasons.push('Expiring Soon')
    if (backups === 0) reasons.push('0 Backup')

    if (reasons.length === 0) return

    const expDate = parseAnyDate(product.expirationDate)
    const daysUntilExpiry = expDate ? differenceInCalendarDays(expDate, nowDate) : null
    const effectiveDays =
      (expired || expiringSoon) && daysUntilExpiry !== null
        ? Math.min(depletion.daysLeft, Math.max(0, daysUntilExpiry))
        : depletion.daysLeft

    result.push({
      product,
      reasons,
      daysLeft: depletion.daysLeft,
      effectiveDays,
      depletionDateStr: formatDateDisplay(depletion.runoutDate),
      expiryDateStr: expDate ? formatDateDisplay(expDate) : null,
      daysUntilExpiry,
      stashCount: backups,
    })
  })

  return result.sort((a, b) => a.effectiveDays - b.effectiveDays)
}
