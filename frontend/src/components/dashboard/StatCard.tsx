import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Package, CreditCard, AlertTriangle, Clock, CheckCircle, ChevronRight } from 'lucide-react'
import type { Product } from '../../types/product'
import { getProductDepletion, getProductConditions } from '../../services/productStorage.ts'
import { formatRupiah, getBackupCount } from '../../utils/formatters.ts'

interface StatCardProps {
  products: Product[]
  isLoading?: boolean
}

export const StatCard: React.FC<StatCardProps> = ({ products }) => {
  const navigate = useNavigate()

  const activeCount = products.length
  const stashCount = products.reduce((sum, p) => sum + getBackupCount(p), 0)

  const totalMonthlySpend = products.reduce((sum, p) => {
    const depletion = getProductDepletion(p)
    if (depletion.lifespanDays > 0 && p.purchasePrice > 0) {
      const costPerDay = p.purchasePrice / depletion.lifespanDays
      return sum + costPerDay * 30
    }
    return sum
  }, 0)
  const dailyRate = totalMonthlySpend / 30

  const lowOrEmptyProducts = products.filter((p) => {
    const c = getProductConditions(p)
    return (
      c.includes('Low Stock') ||
      c.includes('Critical') ||
      c.includes('Out of Stock') ||
      c.includes('Expired')
    )
  })
  const attentionCount = lowOrEmptyProducts.length
  const needsRestockCount = lowOrEmptyProducts.filter((p) => !p.packsBought || p.packsBought <= 1).length
  const inStashCount = lowOrEmptyProducts.filter((p) => p.packsBought && p.packsBought > 1).length

  const trackedDepletions = products.map((p) => getProductDepletion(p))
  const avgLifespan =
    trackedDepletions.length > 0
      ? Math.round(
          trackedDepletions.reduce((sum, d) => sum + d.lifespanDays, 0) / trackedDepletions.length
        )
      : 0

  const cards = [
    {
      id: 'total-products',
      label: 'Total Products',
      to: '/products',
      icon: Package,
      iconBg: 'bg-surface text-primary',
      value: String(activeCount),
      valueClass: 'text-text-primary',
      subtext: `${activeCount} active · ${stashCount} in stash`,
    },
    {
      id: 'monthly-cost',
      label: 'Monthly Consumption Cost',
      to: '/routine',
      icon: CreditCard,
      iconBg: 'bg-surface text-primary',
      value: (
        <span className="inline-flex items-baseline gap-1">
          <span className="text-sm font-semibold text-slate-500">Rp</span>
          <span>
            {totalMonthlySpend > 0 ? Math.round(totalMonthlySpend).toLocaleString('id-ID') : '0'}
          </span>
        </span>
      ),
      valueClass: 'text-dark-blue',
      subtext:
        dailyRate > 0
          ? `${formatRupiah(dailyRate)} / day`
          : 'No active usage cost',
    },
    {
      id: 'needs-attention',
      label: 'Needs Attention',
      to: '/shopping-list',
      icon: attentionCount > 0 ? AlertTriangle : CheckCircle,
      iconBg: attentionCount > 0 ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600',
      value: String(attentionCount),
      valueClass: attentionCount > 0 ? 'text-red-600' : 'text-emerald-700',
      subtext:
        attentionCount > 0
          ? `${needsRestockCount} need restock · ${inStashCount} in stash`
          : 'All items well stocked',
    },
    {
      id: 'average-lifespan',
      label: 'Average Product Lifespan',
      to: '/products',
      icon: Clock,
      iconBg: 'bg-surface text-primary',
      value: (
        <span className="inline-flex items-baseline gap-0.5">
          <span>{avgLifespan > 0 ? avgLifespan : 0}</span>
          <span className="text-base font-semibold text-slate-500">d</span>
        </span>
      ),
      valueClass: 'text-text-primary',
      subtext: `Across ${products.length} ${products.length === 1 ? 'tracked item' : 'tracked items'}`,
    },
  ]

  return (
    <div className="rounded-2xl border border-border-subtle bg-white p-2 shadow-[0_2px_12px_rgba(38,61,89,0.03)]">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-border-subtle">
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => navigate(card.to)}
              className="group flex min-w-0 items-center gap-3.5 p-3.5 text-left rounded-xl hover:bg-slate-50/80 transition-colors cursor-pointer"
            >
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${card.iconBg}`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1">
                  <p className="text-xs font-medium text-slate-500 truncate leading-tight">
                    {card.label}
                  </p>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-300 group-hover:text-dark-blue group-hover:translate-x-0.5 transition-all" />
                </div>
                <div
                  className={`mt-1.5 text-3xl font-extrabold tracking-tight leading-none ${card.valueClass}`}
                >
                  {card.value}
                </div>
                <p className="mt-1.5 text-[11px] font-medium text-slate-500 truncate">
                  {card.subtext}
                </p>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default StatCard
