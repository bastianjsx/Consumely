import React, { useState, useRef, useEffect } from 'react'
import { ChevronDown, Check } from 'lucide-react'

export interface StatusFilterItem {
  value: string
  label: string
  dotClass: string
}

const STATUS_FILTER_OPTIONS: StatusFilterItem[] = [
  { value: 'All', label: 'All Conditions', dotClass: 'bg-slate-300' },
  { value: 'Healthy', label: 'Healthy', dotClass: 'bg-emerald-500' },
  { value: 'Low Stock', label: 'Low Stock', dotClass: 'bg-orange-500' },
  { value: 'Critical', label: 'Critical', dotClass: 'bg-rose-500' },
  { value: 'Expiring Soon', label: 'Expiring Soon', dotClass: 'bg-amber-500' },
  { value: 'Expired', label: 'Expired', dotClass: 'bg-rose-600' },
  { value: 'Out of Stock', label: 'Out of Stock', dotClass: 'bg-slate-400' },
]

export interface StatusFilterDropdownProps {
  value: string
  onChange: (value: string) => void
  counts?: Record<string, number>
  className?: string
}

export const StatusFilterDropdown: React.FC<StatusFilterDropdownProps> = ({
  value,
  onChange,
  counts = {},
  className = '',
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleOutsideClick)
      document.addEventListener('keydown', handleKeyDown)
    }

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const selectedOption =
    STATUS_FILTER_OPTIONS.find((opt) => opt.value === value) || STATUS_FILTER_OPTIONS[0]

  return (
    <div className={`relative inline-block ${className}`} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex w-full items-center gap-2 rounded-lg border border-border-subtle bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-surface/50 transition-all cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-primary/40 select-none shadow-2xs"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <span className="text-[11px] text-slate-400">Condition:</span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-dark-blue">
          <span className={`h-2 w-2 rounded-full shrink-0 ${selectedOption.dotClass}`} aria-hidden="true" />
          <span>{selectedOption.label}</span>
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 ml-auto shrink-0 text-slate-400 transition-transform duration-150 ${
            isOpen ? 'rotate-180 text-primary' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          className="absolute left-0 top-full z-40 mt-1.5 min-w-52.5 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg shadow-slate-900/5 animate-in fade-in zoom-in-95"
        >
          {STATUS_FILTER_OPTIONS.map((opt) => {
            const isSelected = opt.value === value
            const itemCount = counts[opt.value]

            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value)
                  setIsOpen(false)
                }}
                className={`group flex items-center justify-between w-full rounded-lg px-2.5 py-1.5 text-xs transition-colors cursor-pointer text-left ${
                  isSelected
                    ? 'bg-slate-100/80 text-slate-900 font-medium'
                    : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`h-2 w-2 rounded-full shrink-0 ${opt.dotClass}`} aria-hidden="true" />
                  <span className="truncate">{opt.label}</span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 ml-2">
                  {itemCount !== undefined && (
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                        isSelected
                          ? 'bg-white text-slate-700 shadow-2xs border border-slate-200/60'
                          : 'bg-surface text-slate-500'
                      }`}
                    >
                      {itemCount}
                    </span>
                  )}
                  {isSelected ? (
                    <Check className="h-3.5 w-3.5 text-slate-800 stroke-[2.5]" aria-hidden="true" />
                  ) : (
                    <span className="w-3.5" aria-hidden="true" />
                  )}
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default StatusFilterDropdown
