import React, { useState, useRef, useEffect } from 'react'
import { ChevronDown, Check } from 'lucide-react'

export interface DropdownOption {
  value: string
  label: string
}

export interface CustomDropdownProps {
  prefix?: string
  icon?: React.ReactNode
  value: string
  options: DropdownOption[]
  onChange: (value: string) => void
  className?: string
  menuWidthClass?: string
}

export const CustomDropdown: React.FC<CustomDropdownProps> = ({
  prefix,
  icon,
  value,
  options,
  onChange,
  className = '',
  menuWidthClass = 'min-w-[200px]',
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

  const selectedOption = options.find((opt) => opt.value === value) || options[0]

  return (
    <div className={`relative inline-block ${className}`} ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium transition-all cursor-pointer shadow-2xs select-none w-full ${
          isOpen
            ? 'border-primary/50 bg-surface/40 ring-2 ring-primary/20 text-dark-blue'
            : 'border-border-subtle bg-white text-slate-700 hover:bg-surface/50 hover:border-slate-300'
        }`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        {icon && <span className="text-slate-500 shrink-0">{icon}</span>}
        {prefix && <span className="text-slate-500 shrink-0 font-normal">{prefix}</span>}
        <span className="font-semibold text-dark-blue truncate">{selectedOption?.label || value}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 ml-auto shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-primary' : 'text-slate-400'
          }`}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          className={`absolute left-0 top-full z-50 mt-1.5 ${menuWidthClass} w-full rounded-2xl border border-border-subtle bg-white p-1.5 shadow-xl shadow-slate-900/10 animate-in fade-in zoom-in-95`}
        >
          {options.map((opt) => {
            const isSelected = opt.value === value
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
                className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-xl transition-colors cursor-pointer text-left ${
                  isSelected
                    ? 'text-primary bg-surface/70 font-semibold'
                    : 'text-slate-700 hover:text-dark-blue hover:bg-surface/40 font-medium'
                }`}
              >
                <span>{opt.label}</span>
                {isSelected && <Check className="h-4 w-4 text-primary shrink-0 ml-2" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default CustomDropdown
