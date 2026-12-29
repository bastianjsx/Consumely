import React, { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Droplets, Menu } from 'lucide-react'
import { Sidebar } from './Sidebar.tsx'
import { Header } from './Header.tsx'
import { DemoBanner } from './DemoBanner.tsx'
import { isDemoMode } from '../../services/demoMode.ts'

interface DashboardLayoutProps {
  children: React.ReactNode
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  const location = useLocation()
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  useEffect(() => {
    if (!isMenuOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMenuOpen(false)
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isMenuOpen])

  const isProductsPage = location.pathname === '/products'
  const isShoppingListPage = location.pathname === '/shopping-list'

  const headerTitle = isProductsPage
    ? 'My Products'
    : isShoppingListPage
      ? 'Shopping List'
      : undefined
  const headerSubtitle = isProductsPage || isShoppingListPage ? '' : undefined

  return (
    <div className="min-h-screen bg-bg-app lg:pl-64 font-sans">
      <div className="sticky top-0 z-30 flex items-center gap-3 bg-dark-blue px-4 py-2.5 text-white lg:hidden">
        <button
          type="button"
          onClick={() => setIsMenuOpen(true)}
          aria-label="Open navigation menu"
          aria-expanded={isMenuOpen}
          className="-ml-2 rounded-lg p-2 transition-colors hover:bg-white/10 cursor-pointer"
        >
          <Menu className="h-6 w-6" />
        </button>
        <Droplets className="h-5 w-5 text-accent" aria-hidden="true" />
        <span className="text-lg font-bold tracking-tight">Consumely</span>
      </div>

      {isMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setIsMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <Sidebar isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 lg:p-5">
        {isDemoMode && <DemoBanner />}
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
