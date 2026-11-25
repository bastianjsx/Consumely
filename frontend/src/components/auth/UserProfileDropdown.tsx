import React, { useState, useRef, useEffect } from 'react'
import { LogOut, ChevronDown } from 'lucide-react'
import { useAuth } from '../../context/useAuth.ts'

export interface UserProfileDropdownProps {
  compact?: boolean
  className?: string
}

export const UserProfileDropdown: React.FC<UserProfileDropdownProps> = ({
  compact = false,
  className = '',
}) => {
  const { user, logout } = useAuth()
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  if (!user) return null

  const initials = user.name
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'U'

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-2.5 rounded-xl p-1.5 transition-colors hover:bg-white/10 text-left cursor-pointer focus:outline-hidden w-full select-none"
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        {user.pictureUrl ? (
          <img
            src={user.pictureUrl}
            alt={user.name}
            referrerPolicy="no-referrer"
            className="h-8 w-8 rounded-full object-cover border border-white/20 shadow-xs shrink-0"
          />
        ) : (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-dark-blue font-bold text-xs shadow-xs">
            {initials}
          </div>
        )}

        {!compact && (
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-white truncate leading-tight">{user.name}</p>
            <p className="text-[11px] text-white/70 truncate">{user.email}</p>
          </div>
        )}

        <ChevronDown
          className={`h-3.5 w-3.5 text-white/70 ml-auto shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute left-0 bottom-full mb-2 w-full min-w-55 rounded-2xl border border-border-subtle bg-white p-2 shadow-2xl z-50 animate-in fade-in slide-in-from-bottom-2 zoom-in-95">

          <div className="px-3 py-2 border-b border-border-subtle/60">
            <p className="text-xs font-bold text-dark-blue truncate">{user.name}</p>
            <p className="text-[11px] text-slate-500 truncate mt-0.5">{user.email}</p>
          </div>

          <div className="pt-1">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false)
                void logout()
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
