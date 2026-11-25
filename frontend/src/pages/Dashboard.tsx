import React from 'react'
import { StatCard } from '../components/dashboard/StatCard.tsx'
import { ForecastCard } from '../components/dashboard/ForecastCard.tsx'
import { PurchaseAdvice } from '../components/dashboard/PurchaseAdvice.tsx'
import { RunoutTimeline } from '../components/dashboard/RunoutTimeline.tsx'
import { UsageTracking } from '../components/dashboard/UsageTracking.tsx'
import { useProductsQuery } from '../hooks/useProductsQuery.ts'
import { useProductActions } from '../hooks/useProductActions.ts'

export const Dashboard: React.FC = () => {
  const { data, isLoading } = useProductsQuery()
  const products = data?.products ?? []
  const { handleRestock, handleUnbox } = useProductActions()

  return (
    <div className="space-y-5">
      <StatCard products={products} isLoading={isLoading} />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8">
          <ForecastCard products={products} isLoading={isLoading} />
        </div>
        <div className="lg:col-span-4">
          <PurchaseAdvice
            products={products}
            isLoading={isLoading}
            onRestock={handleRestock}
            onUnbox={handleUnbox}
          />
        </div>
      </div>
      <RunoutTimeline
        products={products}
        isLoading={isLoading}
        onRestock={handleRestock}
      />
      <UsageTracking products={products} isLoading={isLoading} />
    </div>
  )
}

export default Dashboard
