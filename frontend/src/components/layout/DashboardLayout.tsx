import React from 'react'
import { useLocation } from 'react-router-dom'
import { Sidebar } from './Sidebar.tsx'
import { Header } from './Header.tsx'

interface DashboardLayoutProps {
  children: React.ReactNode
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  const location = useLocation()
  const isProductsPage = location.pathname === '/products'
  const isShoppingListPage = location.pathname === '/shopping-list'

  const headerTitle = isProductsPage
    ? 'My Products'
    : isShoppingListPage
      ? 'Shopping List'
      : undefined
  const headerSubtitle = isProductsPage || isShoppingListPage ? '' : undefined

  return (
    <div className="min-h-screen bg-bg-app pl-64 font-sans">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 lg:p-5">
        <Header
          title={headerTitle}
          subtitle={headerSubtitle}
          onAddProduct={
            isProductsPage
              ? () => {
                  window.dispatchEvent(new CustomEvent('consumely_open_add_product'))
                }
              : undefined
          }
        />

        <main className="flex-1">
          {children}
        </main>
      </div>
    </div>
  )
}

export default DashboardLayout
