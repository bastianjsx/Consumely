import { format, subDays, addDays } from 'date-fns'
import type { Product, ProductCategory, ProductHistoryLog } from '../types/product.ts'

interface DemoSeed {
  id: string
  name: string
  brand: string
  category: ProductCategory
  packSize: number
  unit: 'ml' | 'g' | 'tablet'
  price: number
  /** Units used per day. 0 means "not sure yet", so the app estimates it. */
  dailyUsage: number
  openedDaysAgo: number
  /** Only set when the pack sat in the stash before being opened. */
  purchasedDaysAgo?: number
  backups: number
  expiresInDays: number
  notes?: string
}

const HISTORY_WINDOW_DAYS = 120
const ESTIMATED_LIFESPAN_DAYS = 60

// Remaining stock is derived from openedDaysAgo and dailyUsage, so the numbers always agree.
const SEEDS: DemoSeed[] = [
  // Needs attention
  { id: 'sunscreen', name: 'Relief Sun Rice + Probiotics SPF50+', brand: 'Beauty of Joseon', category: 'Skincare', packSize: 50, unit: 'ml', price: 189000, dailyUsage: 2, openedDaysAgo: 22, backups: 0, expiresInDays: 540, notes: 'Two-finger amount every morning. Reapply when outdoors.' },
  { id: 'conditioner', name: 'Keratin Smooth Conditioner', brand: 'TRESemmé', category: 'Haircare', packSize: 170, unit: 'ml', price: 38000, dailyUsage: 5, openedDaysAgo: 34, backups: 0, expiresInDays: 420, notes: 'Mid-lengths to ends only. Leave on for 2 minutes.' },
  { id: 'retinol', name: 'Retinol 0.2% Serum', brand: 'The Ordinary', category: 'Skincare', packSize: 30, unit: 'ml', price: 155000, dailyUsage: 1, openedDaysAgo: 10, purchasedDaysAgo: 75, backups: 0, expiresInDays: -5, notes: 'Night use only, always with sunscreen the next day. Check the date before using.' },
  { id: 'clay-mask', name: 'Volcanic Pore Clay Mask', brand: 'Innisfree', category: 'Skincare', packSize: 100, unit: 'g', price: 245000, dailyUsage: 2, openedDaysAgo: 15, purchasedDaysAgo: 48, backups: 0, expiresInDays: 18, notes: 'Twice a week. Will not be finished before it expires, so use it more often.' },
  { id: 'toothpaste', name: 'Repair & Protect Toothpaste', brand: 'Sensodyne', category: 'Mouthcare', packSize: 100, unit: 'g', price: 46000, dailyUsage: 2, openedDaysAgo: 46, backups: 1, expiresInDays: 610, notes: 'Morning and night. Cheaper as a twin pack.' },
  { id: 'toner', name: 'Gokujyun Hydrating Toner', brand: 'Hada Labo', category: 'Skincare', packSize: 170, unit: 'ml', price: 48000, dailyUsage: 4, openedDaysAgo: 34, backups: 0, expiresInDays: 480, notes: 'Two layers after cleansing. Refill pouch is cheaper.' },
  { id: 'body-lotion', name: 'Healthy Bright Body Lotion', brand: 'Vaseline', category: 'Bodycare', packSize: 400, unit: 'ml', price: 62000, dailyUsage: 10, openedDaysAgo: 31, backups: 1, expiresInDays: 390, notes: 'Apply right after showering.' },
  { id: 'fish-oil', name: 'Omega-3 Fish Oil 1000 mg', brand: 'Blackmores', category: 'Vitamins', packSize: 120, unit: 'tablet', price: 285000, dailyUsage: 2, openedDaysAgo: 51, backups: 0, expiresInDays: 260, notes: '2 capsules a day after a meal. Keep the bottle closed and cool.' },

  // Active pack finished, backup ready to unbox
  { id: 'lens-solution', name: 'Contact Lens Solution', brand: 'Opti-Free', category: 'Other', packSize: 300, unit: 'ml', price: 98000, dailyUsage: 10, openedDaysAgo: 30, backups: 1, expiresInDays: 330, notes: 'Use fresh solution every night. Never top up old solution.' },

  // Daily pace unknown, estimated by the app
  { id: 'acne-gel', name: 'Sealing Jell Acne Spot Gel', brand: 'Acnes', category: 'Skincare', packSize: 18, unit: 'g', price: 32000, dailyUsage: 0, openedDaysAgo: 20, backups: 0, expiresInDays: 450, notes: 'Spot treatment only. Daily pace varies, so the app estimates it.' },

  // Healthy
  { id: 'cleanser', name: 'Low pH Good Morning Gel Cleanser', brand: 'COSRX', category: 'Skincare', packSize: 150, unit: 'ml', price: 135000, dailyUsage: 3, openedDaysAgo: 20, backups: 1, expiresInDays: 500, notes: 'Morning and night.' },
  { id: 'niacinamide', name: 'Niacinamide 10% Serum', brand: 'Somethinc', category: 'Skincare', packSize: 20, unit: 'ml', price: 115000, dailyUsage: 1, openedDaysAgo: 6, backups: 1, expiresInDays: 360, notes: '2-3 drops before moisturizer.' },
  { id: 'moisturizer', name: '5X Ceramide Barrier Moisture Gel', brand: 'Skintific', category: 'Skincare', packSize: 30, unit: 'g', price: 139000, dailyUsage: 1, openedDaysAgo: 12, backups: 0, expiresInDays: 700, notes: 'Good for days when skin feels dry or irritated.' },
  { id: 'shampoo', name: 'Hair Fall Control Shampoo', brand: 'Pantene', category: 'Haircare', packSize: 320, unit: 'ml', price: 52000, dailyUsage: 8, openedDaysAgo: 12, backups: 2, expiresInDays: 560, notes: 'Bought 3 at once during a monthly sale.' },
  { id: 'hair-oil', name: 'Extraordinary Hair Oil', brand: "L'Oréal Paris", category: 'Haircare', packSize: 100, unit: 'ml', price: 125000, dailyUsage: 1, openedDaysAgo: 30, backups: 0, expiresInDays: 620, notes: 'One pump on damp hair.' },
  { id: 'body-wash', name: 'Relaxing Aromatic Body Wash', brand: 'Biore', category: 'Bodycare', packSize: 450, unit: 'ml', price: 36000, dailyUsage: 15, openedDaysAgo: 18, backups: 1, expiresInDays: 640 },
  { id: 'deodorant', name: 'Roll-On Deodorant', brand: 'Rexona', category: 'Bodycare', packSize: 45, unit: 'ml', price: 22000, dailyUsage: 1, openedDaysAgo: 10, backups: 0, expiresInDays: 720 },
  { id: 'mouthwash', name: 'Cool Mint Mouthwash', brand: 'Listerine', category: 'Mouthcare', packSize: 500, unit: 'ml', price: 55000, dailyUsage: 20, openedDaysAgo: 5, backups: 0, expiresInDays: 580 },
  { id: 'multivitamin', name: 'Multivitamin C + B Complex', brand: 'Enervon-C', category: 'Vitamins', packSize: 30, unit: 'tablet', price: 45000, dailyUsage: 1, openedDaysAgo: 14, backups: 1, expiresInDays: 310, notes: '1 tablet after breakfast.' },
  { id: 'vitamin-d', name: 'Vitamin D3 1000 IU', brand: 'Blackmores', category: 'Vitamins', packSize: 60, unit: 'tablet', price: 165000, dailyUsage: 1, openedDaysAgo: 8, backups: 0, expiresInDays: 430, notes: 'Take with food.' },
]

const toDate = (date: Date): string => format(date, 'yyyy-MM-dd')

const buildProduct = (seed: DemoSeed, now: Date): Product => {
  const pace = seed.dailyUsage || seed.packSize / ESTIMATED_LIFESPAN_DAYS
  const purchasedDaysAgo = seed.purchasedDaysAgo ?? seed.openedDaysAgo

  return {
    id: `demo-${seed.id}`,
    name: seed.name,
    brand: seed.brand,
    category: seed.category,
    quantity: Number(Math.max(0, seed.packSize - pace * seed.openedDaysAgo).toFixed(1)),
    packSize: seed.packSize,
    unit: seed.unit,
    purchasePrice: seed.price,
    purchaseDate: toDate(subDays(now, purchasedDaysAgo)),
    expirationDate: toDate(addDays(now, seed.expiresInDays)),
    dailyUsage: seed.dailyUsage,
    packsBought: seed.backups + 1,
    openedDate: toDate(subDays(now, seed.openedDaysAgo)),
    productImage: '',
    notes: seed.notes ?? '',
    createdAt: subDays(now, purchasedDaysAgo).toISOString(),
    updatedAt: now.toISOString(),
  }
}

const buildHistory = (seed: DemoSeed, now: Date): ProductHistoryLog[] => {
  const productId = `demo-${seed.id}`
  const { packSize, unit, backups, openedDaysAgo } = seed
  const purchasedDaysAgo = seed.purchasedDaysAgo ?? openedDaysAgo
  const lifespan = Math.round(packSize / (seed.dailyUsage || packSize / ESTIMATED_LIFESPAN_DAYS))
  const logs: ProductHistoryLog[] = []

  // The purchase log must share the purchase date's instant: the spending chart uses it to avoid double counting.
  const add = (daysAgo: number, hourOffset: number, log: Omit<ProductHistoryLog, 'id' | 'productId' | 'timestamp'>) => {
    const time = new Date(toDate(subDays(now, daysAgo))).getTime() + hourOffset * 3600000
    logs.push({ ...log, id: `${productId}-${logs.length}`, productId, timestamp: new Date(time).toISOString() })
  }

  if (openedDaysAgo > 0 && packSize - (seed.dailyUsage || 0) * openedDaysAgo <= 0) {
    add(0, -1, {
      eventType: 'emptied',
      title: 'Marked as Empty',
      description: 'Active pack finished.',
      quantityChange: { from: seed.dailyUsage, to: 0, unit },
    })
  }

  if (purchasedDaysAgo > openedDaysAgo) {
    add(openedDaysAgo, 1, {
      eventType: 'opened',
      title: 'Opened',
      description: `Started using a new pack of ${packSize} ${unit}.`,
    })
    add(purchasedDaysAgo, 0, {
      eventType: 'created',
      title: 'Product Registered',
      description: `Bought 1 pack (${packSize} ${unit}) and stored it for later.`,
    })
    return logs
  }

  const earlierPurchases: number[] = []
  for (let day = purchasedDaysAgo + lifespan; day <= HISTORY_WINDOW_DAYS; day += lifespan) {
    earlierPurchases.push(day)
  }
  const isFirstPurchase = earlierPurchases.length === 0

  add(purchasedDaysAgo, 0, {
    eventType: isFirstPurchase ? 'created' : 'restocked',
    title: isFirstPurchase ? 'Product Registered' : 'Restocked',
    description:
      backups > 0
        ? `Opened a new pack (${packSize} ${unit}) and stored ${backups} backup ${backups === 1 ? 'pack' : 'packs'}.`
        : `Opened a new pack with ${packSize} ${unit}.`,
    quantityChange: { from: 0, to: packSize, unit },
  })

  earlierPurchases.forEach((day, index) => {
    const isOldest = index === earlierPurchases.length - 1
    add(day - lifespan, -1, {
      eventType: 'emptied',
      title: 'Marked as Empty',
      description: `Pack finished after ${lifespan} days.`,
      quantityChange: { from: seed.dailyUsage, to: 0, unit },
    })
    add(day, 0, {
      eventType: 'restocked',
      title: isOldest ? 'First Purchase' : 'Restocked',
      description: `Opened a new pack with ${packSize} ${unit}.`,
      quantityChange: { from: 0, to: packSize, unit },
    })
  })

  return logs
}

export const buildDemoData = (now = new Date()) => ({
  products: SEEDS.map((seed) => buildProduct(seed, now)),
  history: Object.fromEntries(SEEDS.map((seed) => [`demo-${seed.id}`, buildHistory(seed, now)])),
})
