import { z } from 'zod'

export const PRODUCT_CATEGORIES = [
  'Skincare',
  'Haircare',
  'Bodycare',
  'Mouthcare',
  'Vitamins',
  'Other',
] as const

export const formatRupiahInput = (value: string | number): string => {
  const digitsOnly = String(value).replace(/\D/g, '')
  if (!digitsOnly) return ''
  return parseInt(digitsOnly, 10).toLocaleString('id-ID')
}

export const parseRupiahInput = (formattedStr: string): number => {
  const digitsOnly = formattedStr.replace(/\D/g, '')
  return digitsOnly ? parseInt(digitsOnly, 10) : 0
}

export const createProductFormSchema = (isEditing: boolean) =>
  z
    .object({
      name: z
        .string()
        .trim()
        .min(1, 'Product name is required')
        .min(2, 'Product name must be at least 2 characters'),
      brand: z.string(),
      category: z.enum(PRODUCT_CATEGORIES),
      quantity: z.string(),
      packSize: z.string(),
      unit: z.string(),
      purchasePriceFormatted: z.string().min(1, 'Purchase price is required'),
      purchaseDate: z.string().min(1, 'Purchase date is required'),
      expirationDate: z.string(),
      dailyUsage: z.string(),
      isUsageLearned: z.boolean(),
      packsBought: z.string(),
    })
    .superRefine((data, ctx) => {
      const packNum = parseFloat(data.packSize)
      if (!data.packSize || Number.isNaN(packNum) || packNum <= 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['packSize'],
          message: isEditing
            ? 'Pack size must be greater than 0'
            : 'Package size must be greater than 0',
        })
      } else if (!isEditing && data.unit === 'tablet' && !Number.isInteger(Number(data.packSize))) {
        ctx.addIssue({
          code: 'custom',
          path: ['packSize'],
          message: 'Tablet quantity must be an integer',
        })
      }

      if (isEditing) {
        const qtyNum = parseFloat(data.quantity)
        if (!data.quantity || Number.isNaN(qtyNum) || qtyNum < 0) {
          ctx.addIssue({
            code: 'custom',
            path: ['quantity'],
            message: 'Remaining quantity cannot be negative',
          })
        } else if (data.unit === 'tablet' && !Number.isInteger(Number(data.quantity))) {
          ctx.addIssue({
            code: 'custom',
            path: ['quantity'],
            message: 'Tablet quantity must be an integer',
          })
        }
      }

      if (parseRupiahInput(data.purchasePriceFormatted) < 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['purchasePriceFormatted'],
          message: 'Purchase price is required',
        })
      }

      if (!data.isUsageLearned) {
        const usageNum = parseFloat(data.dailyUsage)
        if (!data.dailyUsage || Number.isNaN(usageNum) || usageNum <= 0) {
          ctx.addIssue({
            code: 'custom',
            path: ['dailyUsage'],
            message: 'Please enter your daily pace or choose "Not sure yet"',
          })
        } else if (!Number.isInteger(Number(data.dailyUsage))) {
          ctx.addIssue({
            code: 'custom',
            path: ['dailyUsage'],
            message: 'Daily pace must be a whole number (integer)',
          })
        }
      }

      if (data.expirationDate && data.purchaseDate && data.expirationDate < data.purchaseDate) {
        ctx.addIssue({
          code: 'custom',
          path: ['expirationDate'],
          message: 'Expiration date cannot be earlier than purchase date',
        })
      }
    })

export type ProductFormValues = z.infer<ReturnType<typeof createProductFormSchema>>
