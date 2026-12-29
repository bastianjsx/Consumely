import React, { useState, useEffect, useMemo } from 'react'
import {
  X,
  Calendar,
  CreditCard,
  Clock,
  Layers,
  Sparkles,
  Package,
  Pencil,
  Trash2,
  AlertTriangle,
  FileText,
  History,
  PackagePlus,
  PackageOpen,
  CheckCircle2,
  RotateCcw,
  ChevronDown,
  ArrowUpDown,
  Filter,
} from 'lucide-react'
import type { Product, ProductHistoryLog } from '../../types/product.ts'
import { ProductThumbnail } from '../common/ProductThumbnail.tsx'
import { ConditionBadge } from '../common/ConditionBadge.tsx'
import {
  getProductDepletion,
  getProductConditions,
  getCalculatedRemaining,
  getProductHistory,
  deleteProductHistoryLog,
  clearProductHistory,
} from '../../services/productStorage.ts'
import {
  formatDateDisplay,
  formatDateWithRelative,
  getRelativeDaysDiff,
  formatFriendlyActivityTime,
} from '../../utils/dateUtils.ts'

export interface ProductDetailModalProps {
  product: Product | null
  isOpen: boolean
  onClose: () => void
  onEdit: (product: Product) => void
  onDelete: (product: Product) => void
  initialTab?: 'overview' | 'history'
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  isOpen,
  onClose,
  onEdit,
  onDelete,
  initialTab = 'overview',
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'history'>(initialTab)
  const [historyLogs, setHistoryLogs] = useState<ProductHistoryLog[]>(() =>
    product?.id ? getProductHistory(product.id, product) : []
  )
  const [referenceNow] = useState<number>(() => Date.now())

  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>('all')
  const [selectedDateFilter, setSelectedDateFilter] = useState<string>('all')
  const [customStartDate, setCustomStartDate] = useState<string>('')
  const [customEndDate, setCustomEndDate] = useState<string>('')
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc')
  const [showClearConfirm, setShowClearConfirm] = useState<boolean>(false)

  const handleDeleteHistoryLog = (logId: string) => {
    if (!product?.id) return
    deleteProductHistoryLog(product.id, logId)
    setHistoryLogs((prev) => prev.filter((log) => log.id !== logId))
  }

  const handleClearAllHistory = () => {
    if (!product?.id) return
    clearProductHistory(product.id)
    setHistoryLogs([])
    setShowClearConfirm(false)
  }

  useEffect(() => {
    if (!product?.id) return
    const handleHistoryUpdate = () => {
      setHistoryLogs(getProductHistory(product.id, product))
    }
    window.addEventListener('consumely_history_updated', handleHistoryUpdate)
    window.addEventListener('consumely_products_updated', handleHistoryUpdate)
    return () => {
      window.removeEventListener('consumely_history_updated', handleHistoryUpdate)
      window.removeEventListener('consumely_products_updated', handleHistoryUpdate)
    }
  }, [product?.id, product])

  const filteredAndSortedLogs = useMemo(() => {
    return historyLogs
      .filter((log) => {
        if (selectedTypeFilter !== 'all') {
          const type = selectedTypeFilter
          const title = log.title.toLowerCase()
          if (type === 'restock') {
            if (log.eventType !== 'restocked' && !title.includes('restock')) return false
          } else if (type === 'usage') {
            if (log.eventType !== 'usage' && !title.includes('usage') && !title.includes('dose')) return false
          } else if (type === 'unbox') {
            if (log.eventType !== 'unboxed' && !title.includes('unbox')) return false
          } else if (type === 'adjustment') {
            if (
              log.eventType !== 'adjustment' &&
              !title.includes('adjust') &&
              !title.includes('undo') &&
              !title.includes('restore') &&
              !title.includes('stash')
            )
              return false
          } else if (type === 'empty') {
            if (log.eventType !== 'emptied' && !title.includes('empty')) return false
          } else if (type === 'updated') {
            if (
              log.eventType !== 'updated' &&
              log.eventType !== 'created' &&
              log.eventType !== 'opened' &&
              !title.includes('update') &&
              !title.includes('register') &&
              !title.includes('purchased')
            )
              return false
          }
        }

        if (selectedDateFilter !== 'all') {
          const logTime = new Date(log.timestamp).getTime()
          if (selectedDateFilter === '7d') {
            if (referenceNow - logTime > 7 * 86400000) return false
          } else if (selectedDateFilter === '30d') {
            if (referenceNow - logTime > 30 * 86400000) return false
          } else if (selectedDateFilter === '90d') {
            if (referenceNow - logTime > 90 * 86400000) return false
          } else if (selectedDateFilter === 'custom') {
            if (customStartDate) {
              const startMs = new Date(customStartDate).getTime()
              if (!isNaN(startMs) && logTime < startMs) return false
            }
            if (customEndDate) {
              const endMs = new Date(`${customEndDate}T23:59:59.999`).getTime()
              if (!isNaN(endMs) && logTime > endMs) return false
            }
          }
        }

        return true
      })
      .sort((a, b) => {
        const timeA = new Date(a.timestamp).getTime()
        const timeB = new Date(b.timestamp).getTime()
        return sortOrder === 'desc' ? timeB - timeA : timeA - timeB
      })
  }, [
    historyLogs,
    selectedTypeFilter,
    selectedDateFilter,
    customStartDate,
    customEndDate,
    sortOrder,
    referenceNow,
  ])

  if (!isOpen || !product) return null

  const depletion = getProductDepletion(product)
  const remaining = getCalculatedRemaining(product)
  const stashPacks = Math.max(0, (product.packsBought || 1) - 1)
  const activeDays = depletion.daysLeft
  const totalSupplyDays = activeDays + stashPacks * depletion.lifespanDays
  const totalRunoutDate = new Date(referenceNow + totalSupplyDays * 86400000)
  const conditions = getProductConditions(product)
  const expiryDiff = product.expirationDate ? getRelativeDaysDiff(product.expirationDate) : null
  const isExpired = expiryDiff !== null && expiryDiff < 0

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/40 p-3 sm:p-4 overflow-y-auto"
    >
      <div className="w-full max-w-xl rounded-3xl bg-white p-4 sm:p-6 shadow-2xl animate-in fade-in-50 zoom-in-95 my-4 sm:my-auto">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3.5">
            <ProductThumbnail
              name={product.name}
              category={product.category}
              imageUrl={product.productImage}
              size="lg"
            />
            <div>
              {product.brand && (
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {product.brand}
                </span>
              )}
              <h3 id="detail-modal-title" className="text-xl font-bold text-dark-blue leading-tight">
                {product.name}
              </h3>
              <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                <span className="inline-flex items-center rounded-lg bg-surface/70 px-2.5 py-0.5 text-xs font-semibold text-dark-blue">
                  {product.category}
                </span>
                {conditions.map((cond) => (
                  <ConditionBadge key={cond} condition={cond} />
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1 text-slate-400 hover:bg-surface hover:text-dark-blue cursor-pointer transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center gap-2 mt-5 border-b border-border-subtle pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'overview'
                ? 'bg-dark-blue text-white shadow-2xs'
                : 'text-slate-600 hover:text-dark-blue hover:bg-surface'
            }`}
          >
            <span>Overview</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'history'
                ? 'bg-dark-blue text-white shadow-2xs'
                : 'text-slate-600 hover:text-dark-blue hover:bg-surface'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            <span>History Log</span>
            {historyLogs.length > 0 && (
              <span
                className={`ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                  activeTab === 'history' ? 'bg-white/20 text-white' : 'bg-surface text-slate-600'
                }`}
              >
                {historyLogs.length}
              </span>
            )}
          </button>
        </div>

        {activeTab === 'overview' && (
          <div className="space-y-4 mt-4 animate-in fade-in-50 duration-150">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-2xl border border-border-subtle bg-surface/30 p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <Layers className="h-3.5 w-3.5 text-slate-500" />
                  <span>Remaining</span>
                </div>
                <p className="mt-2 text-base sm:text-lg font-bold text-dark-blue">
                  {remaining} <span className="text-xs font-normal text-slate-600">{product.unit}</span>
                </p>
              </div>

              <div className="rounded-2xl border border-border-subtle bg-surface/30 p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <Package className="h-3.5 w-3.5 text-slate-500" />
                  <span>Stock</span>
                </div>
                <p className="mt-2 text-base sm:text-lg font-bold text-dark-blue">
                  {product.packsBought || 1}{' '}
                  <span className="text-xs font-normal text-slate-600">
                    {(product.packsBought || 1) === 1 ? 'pack' : 'packs'}
                  </span>
                </p>
              </div>

              <div className="rounded-2xl border border-border-subtle bg-surface/30 p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <Clock className="h-3.5 w-3.5 text-slate-500" />
                  <span>Daily Pace</span>
                </div>
                <p className="mt-2 text-base sm:text-lg font-bold text-dark-blue">
                  {product.dailyUsage && product.dailyUsage > 0 ? (
                    <>
                      {product.dailyUsage}{' '}
                      <span className="text-xs font-normal text-slate-600">{product.unit}/day</span>
                    </>
                  ) : (
                    <span className="text-xs font-normal text-slate-400 italic">Adaptive</span>
                  )}
                </p>
              </div>

              <div className="rounded-2xl border border-border-subtle bg-surface/30 p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <Sparkles className="h-3.5 w-3.5 text-slate-500" />
                  <span>Est. Supply</span>
                </div>
                <p className="mt-2 text-base sm:text-lg font-bold text-primary">
                  ~{totalSupplyDays} days{depletion.isAdaptive ? ' (est.)' : ''}
                </p>
                {stashPacks > 0 && (
                  <div className="text-[10px] text-slate-400 font-normal leading-tight mt-0.5 space-y-0.5">
                    <div>~{activeDays}d active</div>
                    <div>{stashPacks} in stash</div>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-border-subtle bg-white p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-slate-400" />
                  Purchase Price
                </span>
                <span className="font-bold text-dark-blue">
                  Rp {product.purchasePrice.toLocaleString('id-ID')}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-500 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  Purchase Date
                </span>
                <span className="font-semibold text-slate-700">
                  {formatDateDisplay(product.purchaseDate)}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-500 flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  Expiration Date
                </span>
                <span
                  className={`font-semibold flex items-center gap-1.5 ${
                    isExpired ? 'text-rose-600 font-bold' : 'text-slate-700'
                  }`}
                >
                  {isExpired && <AlertTriangle className="h-3.5 w-3.5 text-rose-500" />}
                  {product.expirationDate
                    ? formatDateWithRelative(product.expirationDate)
                    : 'No expiration'}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-500 flex items-center gap-2">
                  <Clock className="h-4 w-4 text-slate-400" />
                  Estimated Runout
                </span>
                <div className="text-right">
                  <span className="font-semibold text-slate-700 block">
                    {formatDateDisplay(totalRunoutDate)} (~{totalSupplyDays} days left)
                  </span>
                  {stashPacks > 0 && (
                    <span className="text-[10px] text-slate-400 block">
                      Active bottle: {formatDateDisplay(depletion.runoutDate)} (~{activeDays}d)
                    </span>
                  )}
                </div>
              </div>

              {product.notes && (
                <div className="pt-2 border-t border-border-subtle/50 flex flex-col gap-1">
                  <span className="text-slate-500 flex items-center gap-2 font-medium">
                    <FileText className="h-4 w-4 text-slate-400" />
                    Notes &amp; Instructions
                  </span>
                  <p className="text-xs text-slate-700 leading-relaxed pl-6">
                    {product.notes}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="mt-4 space-y-3 animate-in fade-in-50 duration-150">
            <div className="space-y-2.5 pb-2.5 border-b border-border-subtle/70">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-dark-blue">
                    {filteredAndSortedLogs.length}{' '}
                    {filteredAndSortedLogs.length === 1 ? 'activity' : 'activities'}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    • {sortOrder === 'desc' ? 'Newest first' : 'Oldest first'}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
                    title={sortOrder === 'desc' ? 'Switch to Oldest first' : 'Switch to Newest first'}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-dark-blue px-2 py-1 rounded-lg hover:bg-surface transition-colors cursor-pointer"
                  >
                    <ArrowUpDown className="h-3 w-3 text-slate-400" />
                    <span>{sortOrder === 'desc' ? 'Newest' : 'Oldest'}</span>
                  </button>

                  {historyLogs.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowClearConfirm((prev) => !prev)}
                      title="Clear all activity history"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2 py-1 rounded-lg transition-colors cursor-pointer border border-transparent hover:border-rose-200"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Clear All</span>
                    </button>
                  )}
                </div>
              </div>

              {showClearConfirm && (
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs animate-in fade-in-50">
                  <span className="text-rose-800 font-semibold">
                    Clear all {historyLogs.length} activity records?
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowClearConfirm(false)}
                      className="px-2.5 py-1 text-slate-600 hover:bg-white rounded-lg font-medium transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleClearAllHistory}
                      className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-semibold transition-colors cursor-pointer shadow-2xs"
                    >
                      Confirm Clear
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-32.5">
                  <select
                    value={selectedTypeFilter}
                    onChange={(e) => setSelectedTypeFilter(e.target.value)}
                    className="w-full appearance-none rounded-xl border border-border-subtle bg-white pl-3 pr-8 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-surface/50 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer transition-all"
                  >
                    <option value="all">All Activities</option>
                    <option value="restock">Restock</option>
                    <option value="usage">Usage</option>
                    <option value="unbox">Unbox</option>
                    <option value="adjustment">Stock Adjustment</option>
                    <option value="empty">Marked as Empty</option>
                    <option value="updated">Product Updated</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                </div>

                <div className="relative flex-1 min-w-32.5">
                  <select
                    value={selectedDateFilter}
                    onChange={(e) => setSelectedDateFilter(e.target.value)}
                    className="w-full appearance-none rounded-xl border border-border-subtle bg-white pl-3 pr-8 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-surface/50 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer transition-all"
                  >
                    <option value="all">All Time</option>
                    <option value="7d">Last 7 days</option>
                    <option value="30d">Last 30 days</option>
                    <option value="90d">Last 90 days</option>
                    <option value="custom">Custom date range</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                </div>

                {(selectedTypeFilter !== 'all' || selectedDateFilter !== 'all' || customStartDate || customEndDate) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTypeFilter('all')
                      setSelectedDateFilter('all')
                      setCustomStartDate('')
                      setCustomEndDate('')
                    }}
                    className="text-[11px] font-semibold text-primary hover:text-dark-blue px-2 py-1.5 rounded-lg hover:bg-primary/5 transition-colors cursor-pointer shrink-0"
                  >
                    Reset
                  </button>
                )}
              </div>

              {selectedDateFilter === 'custom' && (
                <div className="flex items-center gap-2 pt-1 animate-in fade-in duration-150 text-xs">
                  <div className="flex-1">
                    <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Start Date</label>
                    <input
                      type="date"
                      value={customStartDate}
                      onChange={(e) => setCustomStartDate(e.target.value)}
                      className="w-full rounded-lg border border-border-subtle bg-white px-2 py-1 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
                    />
                  </div>
                  <span className="text-slate-400 self-end pb-1.5">to</span>
                  <div className="flex-1">
                    <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">End Date</label>
                    <input
                      type="date"
                      value={customEndDate}
                      onChange={(e) => setCustomEndDate(e.target.value)}
                      className="w-full rounded-lg border border-border-subtle bg-white px-2 py-1 text-xs text-slate-700 focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="max-h-85 overflow-y-auto pr-1 space-y-3">
              {historyLogs.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border-subtle bg-surface/30 p-8 text-center space-y-2">
                  <Clock className="h-8 w-8 text-slate-300 mx-auto" />
                  <p className="text-xs font-semibold text-slate-700">No activity logged yet</p>
                  <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                    When you restock, unbox a backup package, or mark this product as empty, history records will appear here chronologically.
                  </p>
                  {product.purchaseDate && (
                    <div className="mt-3 inline-flex items-center gap-2 rounded-lg bg-white border border-border-subtle px-3 py-1.5 text-[11px] text-slate-600">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      <span>Purchased on {formatDateDisplay(product.purchaseDate)}</span>
                    </div>
                  )}
                </div>
              ) : filteredAndSortedLogs.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border-subtle bg-surface/30 p-6 text-center space-y-2">
                  <Filter className="h-6 w-6 text-slate-300 mx-auto" />
                  <p className="text-xs font-semibold text-slate-700">No matching activities found</p>
                  <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                    No transactions match your active filters. Try selecting a different transaction type or date range.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTypeFilter('all')
                      setSelectedDateFilter('all')
                      setCustomStartDate('')
                      setCustomEndDate('')
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 px-3 py-1 text-xs font-semibold cursor-pointer transition-colors mt-1"
                  >
                    Clear Filters
                  </button>
                </div>
              ) : (
                <div className="relative pl-6 space-y-3.5 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                  {filteredAndSortedLogs.map((log) => {
                    const isRestock =
                      log.eventType === 'restocked' || log.title.toLowerCase().includes('restock')
                    const isUnbox =
                      log.eventType === 'unboxed' || log.title.toLowerCase().includes('unbox')
                    const isEmptied =
                      log.eventType === 'emptied' || log.title.toLowerCase().includes('empty')
                    const isAdjustment =
                      log.eventType === 'adjustment' ||
                      log.title.toLowerCase().includes('adjust') ||
                      log.title.toLowerCase().includes('undo') ||
                      log.title.toLowerCase().includes('restore') ||
                      log.title.toLowerCase().includes('stash')
                    const isUsage =
                      log.eventType === 'usage' || log.title.toLowerCase().includes('usage')

                    const badgeBg = isRestock
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : isUnbox
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : isEmptied
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : isAdjustment
                            ? 'bg-sky-50 text-sky-700 border-sky-200'
                            : isUsage
                              ? 'bg-teal-50 text-teal-700 border-teal-200'
                              : 'bg-indigo-50 text-indigo-700 border-indigo-200'

                    const IconComponent = isRestock
                      ? PackagePlus
                      : isUnbox
                        ? PackageOpen
                        : isEmptied
                          ? CheckCircle2
                          : isAdjustment
                            ? RotateCcw
                            : isUsage
                              ? Clock
                              : Package

                    const fromBackups = log.packsChange
                      ? Math.max(0, log.packsChange.from - 1)
                      : null
                    const toBackups = log.packsChange
                      ? Math.max(0, log.packsChange.to - 1)
                      : null

                    return (
                      <div key={log.id} className="relative group">
                        <div
                          className={`absolute -left-6 top-3 flex h-5 w-5 items-center justify-center rounded-full border shadow-2xs ${badgeBg}`}
                        >
                          <IconComponent className="h-2.5 w-2.5" />
                        </div>

                        <div className="rounded-2xl border border-border-subtle bg-white p-3.5 hover:shadow-2xs transition-shadow space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-0.5 rounded-lg border ${badgeBg}`}
                            >
                              <span>{log.title}</span>
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-slate-400 font-medium whitespace-nowrap">
                                {formatFriendlyActivityTime(log.timestamp)}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleDeleteHistoryLog(log.id)}
                                title="Delete this activity record"
                                className="text-slate-300 hover:text-rose-600 hover:bg-rose-50 p-1 rounded-md transition-colors cursor-pointer"
                                aria-label="Delete this activity log"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          {log.quantityChange && (
                            <div className="space-y-0.5">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                Active quantity
                              </span>
                              <div className="text-xs font-bold text-dark-blue flex items-center gap-1.5">
                                <span>{log.quantityChange.from}</span>
                                <span className="text-slate-400 font-normal">→</span>
                                <span>{log.quantityChange.to}</span>
                                <span className="text-xs font-normal text-slate-500">
                                  {log.quantityChange.unit}
                                </span>
                              </div>
                            </div>
                          )}

                          {fromBackups !== null && toBackups !== null && (
                            <div className={`${log.quantityChange ? 'pt-2 border-t border-border-subtle/50' : ''} space-y-0.5`}>
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                Backup quantity
                              </span>
                              <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                                <span>{fromBackups}</span>
                                <span className="text-slate-400 font-normal">→</span>
                                <span>{toBackups}</span>
                                <span className="text-xs font-normal text-slate-500">
                                  {toBackups === 1 ? 'pack' : 'packs'}
                                </span>
                              </div>
                            </div>
                          )}

                          {isEmptied && (
                            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 pt-0.5">
                              <span>Condition:</span>
                              <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                                Out of Stock
                              </span>
                            </div>
                          )}

                          {!log.quantityChange && fromBackups === null && toBackups === null && log.description && (
                            <p className="text-xs text-slate-600 leading-relaxed">
                              {log.description}
                            </p>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 mt-6 pt-3 border-t border-border-subtle/70">
          <button
            type="button"
            onClick={() => {
              onDelete(product)
              onClose()
            }}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:text-red-700 cursor-pointer transition-colors"
          >
            <Trash2 className="h-4 w-4" />
            <span>Delete</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onEdit(product)
              onClose()
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-dark-blue cursor-pointer shadow-xs transition-colors"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Edit</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export default ProductDetailModal
