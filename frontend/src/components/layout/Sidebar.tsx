import React from 'react'
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Package,
  CalendarCheck,
  ShoppingCart,
  BarChart3,
  Droplets,
  X,
} from 'lucide-react'
import { UserProfileDropdown } from '../auth/UserProfileDropdown.tsx'

export interface NavItem {
  label: string
  path: string
  icon: React.ComponentType<{ className?: string }>
  badge?: {
    count: number
    variant?: 'red' | 'amber'
  }
}

export interface SidebarProps {
  className?: string
  items?: NavItem[]
  isOpen?: boolean
  onClose?: () => void
}

export const Sidebar: React.FC<SidebarProps> = ({
  className = '',
  items,
  isOpen = false,
  onClose,
}) => {
  const defaultNavItems: NavItem[] = [
    { label: 'Dashboard', path: '/', icon: LayoutDashboard },
    { label: 'My Products', path: '/products', icon: Package },
    { label: 'Shopping List', path: '/shopping-list', icon: ShoppingCart },
    { label: 'Routine', path: '/routine', icon: CalendarCheck },
    { label: 'Analytics', path: '/analytics', icon: BarChart3 },
  ]

  const navItems = items || defaultNavItems

  return (
    <aside
      className={`fixed top-0 bottom-0 left-0 z-50 flex w-64 flex-col justify-between bg-dark-blue text-white p-5 shadow-2xl lg:shadow-lg overflow-y-auto transition-[transform,visibility] duration-300 ease-in-out select-none ${
        isOpen ? 'translate-x-0' : 'invisible -translate-x-full lg:visible lg:translate-x-0'
      } ${className}`}
      aria-label="Sidebar Navigation"
    >
      <div>
        <div className="flex items-center justify-between px-2 pt-1 pb-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent/15 border border-accent/30 text-accent shadow-xs">
              <Droplets className="h-5 w-5" />
            </div>
            <div>
              <span className="block font-bold text-2xl leading-tight tracking-tight text-white">
                Consumely
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation sidebar"
            className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white transition-colors lg:hidden cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="mt-6 space-y-1.5" aria-label="Main Navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              onClick={onClose}
              className={({ isActive }) =>
                `group relative flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-white/12 text-white shadow-xs font-semibold'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span
                      className="absolute left-0 top-1.5 bottom-1.5 w-0.75 rounded-r-full bg-accent"
                      aria-hidden="true"
                    />
                  )}

                  <div className="flex items-center gap-3.5 min-w-0">
                    <item.icon
                      className={`h-4 w-4 shrink-0 transition-colors ${
                        isActive ? 'text-accent' : 'text-white/60 group-hover:text-white'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </div>

                  {item.badge && item.badge.count > 0 && (
                    <span
                      className={`ml-auto flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold leading-none tracking-tight shadow-xs ${
                        item.badge.variant === 'red'
                          ? 'bg-red-500 text-white'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold'
                      }`}
                    >
                      {item.badge.count}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="pt-3 border-t border-white/10">
        <UserProfileDropdown className="w-full" />
      </div>
    </aside>
  )
}

export default Sidebar
