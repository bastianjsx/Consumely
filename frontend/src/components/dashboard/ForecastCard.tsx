import React, { useState, useMemo } from 'react'
import { Calendar, CheckCircle2 } from 'lucide-react'
import type { Product } from '../../types/product.ts'
import {
  getCalculatedRemaining,
  getProductHistory,
  isProductExpired,
} from '../../services/productStorage.ts'

interface MonthlyBarData {
  id: string
  month: string
  label: string
  shortLabel: string
  actualSpend: number
  projectedSpend: number
  totalSpendFormatted: string
  status: 'actual' | 'current' | 'projected'
}

interface ForecastCardProps {
  products: Product[]
  isLoading?: boolean
  referenceTimeMs?: number
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]
const SHORT_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const generateMonthlyWindows = (nowMs: number) => {
  const base = new Date(nowMs)
  const windows: { y: number; mIdx: number; status: 'actual' | 'current' | 'projected' }[] = []
  for (let offset = -3; offset <= 2; offset++) {
    const d = new Date(base.getFullYear(), base.getMonth() + offset, 1)
    windows.push({
      y: d.getFullYear(),
      mIdx: d.getMonth(),
      status: offset < 0 ? 'actual' : offset === 0 ? 'current' : 'projected',
    })
  }
  return windows
}

export const ForecastCard: React.FC<ForecastCardProps> = ({ products, referenceTimeMs }) => {
  const [hoveredBar, setHoveredBar] = useState<MonthlyBarData | null>(null)
  const [currentTime] = useState<number>(() => Date.now())

  const monthlyData: MonthlyBarData[] = useMemo(() => {
    if (products.length === 0) return []

    const nowMs = referenceTimeMs ?? currentTime
    const windows = generateMonthlyWindows(nowMs)
    const months: MonthlyBarData[] = []

    const historyMap = new Map<string, ReturnType<typeof getProductHistory>>()
    products.forEach((p) => {
      try {
        historyMap.set(p.id, getProductHistory(p.id, p))
      } catch {
        historyMap.set(p.id, [])
      }
    })

    windows.forEach(({ y, mIdx, status }) => {
      let actualSpend = 0
      products.forEach((p) => {
        if (p.purchaseDate) {
          const pDate = new Date(p.purchaseDate)
          if (pDate.getFullYear() === y && pDate.getMonth() === mIdx) {
            actualSpend += p.purchasePrice
          }
        }

        const history = historyMap.get(p.id) || []
        history.forEach((log) => {
          if (log.eventType === 'restocked' && log.timestamp) {
            const logDate = new Date(log.timestamp)
            if (logDate.getFullYear() === y && logDate.getMonth() === mIdx) {
              const pDate = p.purchaseDate ? new Date(p.purchaseDate) : null
              const isSameAsPurchaseDate =
                pDate &&
                pDate.getFullYear() === logDate.getFullYear() &&
                pDate.getMonth() === logDate.getMonth() &&
                pDate.getDate() === logDate.getDate()
              if (!isSameAsPurchaseDate) {
                const packs = log.packsChange ? Math.max(1, log.packsChange.to - log.packsChange.from) : 1
                actualSpend += p.purchasePrice * packs
              }
            }
          }
        })
      })

      let projectedSpend = 0

      if (status === 'actual') {
        projectedSpend = actualSpend
      } else if (status === 'current') {
        let upcomingRestockThisMonth = 0
        const baseDate = new Date(nowMs)
        const currentYear = baseDate.getFullYear()
        const currentMonth = baseDate.getMonth()

        products.forEach((p) => {
          const rem = getCalculatedRemaining(p, nowMs)
          const packSize = p.packSize && p.packSize > 0 ? p.packSize : (p.quantity > 0 ? p.quantity : 1)
          const usage = p.dailyUsage && p.dailyUsage > 0 ? p.dailyUsage : (packSize > 0 ? packSize / 60 : 1)
          const stashCount = Math.max(0, (p.packsBought || 1) - 1)
          const isOut = rem <= 0 || isProductExpired(p, nowMs)
          const daysLeft = isOut ? 0 : Math.max(0, Math.floor(rem / usage))
          const runoutDate = new Date(nowMs + daysLeft * 86400000)

          if (
            runoutDate.getFullYear() === currentYear &&
            runoutDate.getMonth() === currentMonth
          ) {
            if (stashCount === 0) {
              upcomingRestockThisMonth += p.purchasePrice
            }
          }
        })

        projectedSpend = actualSpend + upcomingRestockThisMonth
      } else {
        products.forEach((p) => {
          const rem = getCalculatedRemaining(p, nowMs)
          const packSize = p.packSize && p.packSize > 0 ? p.packSize : (p.quantity > 0 ? p.quantity : 1)
          const usage = p.dailyUsage && p.dailyUsage > 0 ? p.dailyUsage : (packSize > 0 ? packSize / 60 : 1)
          const lifespanDays = Math.max(1, Math.round(packSize / usage))
          let stash = Math.max(0, (p.packsBought || 1) - 1)
          let curDays = (rem <= 0 || isProductExpired(p, nowMs)) ? 0 : Math.max(0, Math.floor(rem / usage))

          while (curDays <= 210) {
            const depletionDate = new Date(nowMs + curDays * 86400000)
            if (stash > 0) {
              stash -= 1
              curDays += lifespanDays
            } else {
              if (
                depletionDate.getFullYear() === y &&
                depletionDate.getMonth() === mIdx
              ) {
                if (depletionDate.getTime() > nowMs) {
                  projectedSpend += p.purchasePrice
                }
              }
              curDays += lifespanDays
            }
          }
        })
      }

      const totalDisplay = status === 'actual' ? actualSpend : projectedSpend
      const shortLabel =
        totalDisplay >= 1000000
          ? `${(totalDisplay / 1000000).toFixed(1)}M`
          : totalDisplay >= 1000
          ? `${Math.round(totalDisplay / 1000)}K`
          : `${totalDisplay}`

      const baseYear = new Date(nowMs).getFullYear()
      const displayLabel = y > baseYear ? `${SHORT_NAMES[mIdx]} '${String(y).slice(-2)}` : SHORT_NAMES[mIdx]

      months.push({
        id: `${y}-${mIdx}`,
        month: y > baseYear ? `${MONTH_NAMES[mIdx]} ${y}` : MONTH_NAMES[mIdx],
        label: displayLabel,
        shortLabel,
        actualSpend,
        projectedSpend,
        totalSpendFormatted: `Rp ${totalDisplay.toLocaleString('id-ID')}`,
        status,
      })
    })

    return months
  }, [products, referenceTimeMs, currentTime])

  const currentMonthData = monthlyData.find((m) => m.status === 'current')
  const currentActual = currentMonthData ? currentMonthData.actualSpend : 0
  const currentProjected = currentMonthData ? currentMonthData.projectedSpend : 0

  const maxSpend = useMemo(() => {
    if (monthlyData.length === 0) return 1000000
    const highest = Math.max(...monthlyData.map((d) => Math.max(d.actualSpend, d.projectedSpend)), 0)
    return highest > 0 ? Math.ceil(highest * 1.25) : 1000000
  }, [monthlyData])

  const chartBaseY = 140
  const chartTopY = 20
  const chartRangeY = chartBaseY - chartTopY
  const getY = (val: number) => chartBaseY - (Math.min(val, maxSpend) / maxSpend) * chartRangeY

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-border-subtle bg-white p-5 shadow-[0_2px_12px_rgba(38,61,89,0.03)] relative">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-border-subtle/60">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-[15px] font-semibold text-text-primary">
              Monthly Restock Spending
            </h3>
          </div>
          <p className="text-[12px] text-slate-600 mt-0.5">
            Actual vs. projected monthly spending
          </p>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto text-[11px] text-slate-600">
          <div className="hidden sm:flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-xs bg-primary" />
              <span>Actual</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-xs border border-primary/60 bg-[repeating-linear-gradient(45deg,#527DAA,#527DAA_2px,transparent_2px,transparent_4px)]" />
              <span>Projected</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-1.5 w-3 rounded-full bg-accent" />
              <span>Current Pace</span>
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-border-subtle bg-surface/40 px-2.5 py-1 text-[11px] font-semibold text-dark-blue">
            <span>Rolling 6 Months</span>
          </div>
        </div>
      </div>

      <div className="my-2.5 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border-subtle rounded-xl bg-surface/40 p-2.5 border border-border-subtle/70 text-xs">
        <div className="flex items-center gap-2.5 pr-2 pb-2 sm:pb-0">
          <div className="h-2.5 w-2.5 rounded-full bg-primary shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <span className="text-[11px] text-slate-600 font-medium truncate block">
              Actual Spend (To Date)
            </span>
            <p className="text-[13px] font-bold text-dark-blue leading-tight mt-0.5">
              Rp {currentActual.toLocaleString('id-ID')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 pl-0 sm:pl-3.5 pr-2 py-2 sm:py-0">
          <div className="h-2.5 w-2.5 rounded-xs border border-primary bg-[repeating-linear-gradient(45deg,#527DAA,#527DAA_1px,transparent_1px,transparent_3px)] shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <span className="text-[11px] text-slate-600 font-medium truncate block">
              Projected Spend (Month-End)
            </span>
            <p className="text-[13px] font-bold text-primary leading-tight mt-0.5">
              Rp {currentProjected.toLocaleString('id-ID')}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-start gap-2.5 pl-0 sm:pl-3.5 pt-2 sm:pt-0">
          <div className="min-w-0">
            <span className="text-[11px] text-slate-600 font-medium truncate block">
              Forecast Status
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800 border border-emerald-200/60">
                <CheckCircle2 className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                <span>{products.length > 0 ? 'On Track' : 'Empty'}</span>
              </span>
              {currentProjected > currentActual && (
                <span className="text-[10px] text-slate-600 font-medium hidden md:inline">
                  · Rp {(currentProjected - currentActual).toLocaleString('id-ID')} left
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {products.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-surface text-slate-400 mb-2.5">
            <Calendar className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-text-primary">No spending data recorded</p>
          <p className="text-xs text-slate-500 mt-1 max-w-sm">
            Add products to your inventory to view actual and projected monthly restock spending.
          </p>
        </div>
      ) : (
        <>
          <div className="relative mt-1 flex-1 min-h-43.75">
            <div className="absolute inset-0 pointer-events-none text-[10px] font-semibold text-slate-600">
              <span className="absolute left-0 w-11 text-right -translate-y-1/2" style={{ top: '13.33%' }}>
                Rp {maxSpend >= 1000000 ? `${(maxSpend / 1000000).toFixed(1)}M` : `${Math.round(maxSpend / 1000)}K`}
              </span>
              <span className="absolute left-0 w-11 text-right -translate-y-1/2" style={{ top: '53.33%' }}>
                Rp {maxSpend >= 1000000 ? `${((maxSpend * 0.5) / 1000000).toFixed(1)}M` : `${Math.round((maxSpend * 0.5) / 1000)}K`}
              </span>
              <span className="absolute left-0 w-11 text-right -translate-y-1/2" style={{ top: '93.33%' }}>
                Rp 0
              </span>
            </div>

            <div className="absolute inset-y-0 left-13 right-2">
              <svg
                className="h-full w-full overflow-visible"
                viewBox="0 0 500 150"
                preserveAspectRatio="none"
                role="img"
                aria-label="Monthly restock spending discrete bar chart"
              >
                <title>Monthly Restock Totals</title>
                <defs>
                  <pattern
                    id="hatchedBarPattern"
                    width="6"
                    height="6"
                    patternTransform="rotate(45 0 0)"
                    patternUnits="userSpaceOnUse"
                  >
                    <line x1="0" y1="0" x2="0" y2="6" stroke="#527DAA" strokeWidth="2.5" strokeOpacity="0.4" />
                  </pattern>
                </defs>

                <line x1="0" y1="20" x2="500" y2="20" stroke="#E5EAF1" strokeWidth="1" strokeDasharray="3,3" />
                <line x1="0" y1="80" x2="500" y2="80" stroke="#E5EAF1" strokeWidth="1" strokeDasharray="3,3" />
                <line x1="0" y1={chartBaseY} x2="500" y2={chartBaseY} stroke="#CBD5E1" strokeWidth="1.5" />

                {monthlyData.map((d, index) => {
                  const barWidth = 28
                  const r = 5
                  const xCenter = 40 + index * 70
                  const xPos = xCenter - barWidth / 2
                  const isHovered = hoveredBar?.id === d.id

                  if (d.status === 'actual') {
                    const y = getY(d.actualSpend)
                    return (
                      <g key={d.id} onMouseEnter={() => setHoveredBar(d)} onMouseLeave={() => setHoveredBar(null)} className="cursor-pointer">
                        <text
                          x={xCenter}
                          y={y - 6}
                          textAnchor="middle"
                          className={`text-[9px] font-semibold transition-colors select-none ${
                            isHovered ? 'fill-dark-blue font-bold' : 'fill-slate-500'
                          }`}
                        >
                          {d.shortLabel}
                        </text>
                        <path
                          d={`M ${xPos} ${chartBaseY} L ${xPos} ${y + r} Q ${xPos} ${y} ${xPos + r} ${y} L ${xPos + barWidth - r} ${y} Q ${xPos + barWidth} ${y} ${xPos + barWidth} ${y + r} L ${xPos + barWidth} ${chartBaseY} Z`}
                          className={`transition-all duration-150 ${isHovered ? 'fill-dark-blue' : 'fill-primary'}`}
                        />
                      </g>
                    )
                  }

                  if (d.status === 'current') {
                    const actualY = getY(d.actualSpend)
                    const totalY = getY(d.projectedSpend)

                    return (
                      <g key={d.id} onMouseEnter={() => setHoveredBar(d)} onMouseLeave={() => setHoveredBar(null)} className="cursor-pointer">
                        <text
                          x={xCenter}
                          y={totalY - 6}
                          textAnchor="middle"
                          className={`text-[9px] font-semibold transition-colors select-none ${
                            isHovered ? 'fill-dark-blue font-bold' : 'fill-sky-700 font-bold'
                          }`}
                        >
                          {d.shortLabel}
                        </text>
                        <path
                          d={`M ${xPos} ${actualY} L ${xPos} ${totalY + r} Q ${xPos} ${totalY} ${xPos + r} ${totalY} L ${xPos + barWidth - r} ${totalY} Q ${xPos + barWidth} ${totalY} ${xPos + barWidth} ${totalY + r} L ${xPos + barWidth} ${actualY}`}
                          fill="url(#hatchedBarPattern)"
                        />
                        <path
                          d={`M ${xPos} ${actualY} L ${xPos} ${totalY + r} Q ${xPos} ${totalY} ${xPos + r} ${totalY} L ${xPos + barWidth - r} ${totalY} Q ${xPos + barWidth} ${totalY} ${xPos + barWidth} ${totalY + r} L ${xPos + barWidth} ${actualY}`}
                          fill="none"
                          stroke="#527DAA"
                          strokeWidth="1.5"
                          strokeDasharray="2,2"
                        />
                        <rect
                          x={xPos}
                          y={actualY}
                          width={barWidth}
                          height={chartBaseY - actualY}
                          className={isHovered ? 'fill-dark-blue' : 'fill-primary'}
                        />
                        <line
                          x1={xPos - 5}
                          y1={actualY}
                          x2={xPos + barWidth + 5}
                          y2={actualY}
                          stroke="#38BDF8"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                        />
                        <circle cx={xCenter} cy={actualY} r="4" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="2" />
                      </g>
                    )
                  }

                  const projY = getY(d.projectedSpend)
                  return (
                    <g key={d.id} onMouseEnter={() => setHoveredBar(d)} onMouseLeave={() => setHoveredBar(null)} className="cursor-pointer">
                      <text
                        x={xCenter}
                        y={projY - 6}
                        textAnchor="middle"
                        className={`text-[9px] font-semibold transition-colors select-none ${
                          isHovered ? 'fill-dark-blue font-bold' : 'fill-slate-500'
                        }`}
                      >
                        {d.shortLabel}
                      </text>
                      <path
                        d={`M ${xPos} ${chartBaseY} L ${xPos} ${projY + r} Q ${xPos} ${projY} ${xPos + r} ${projY} L ${xPos + barWidth - r} ${projY} Q ${xPos + barWidth} ${projY} ${xPos + barWidth} ${projY + r} L ${xPos + barWidth} ${chartBaseY} Z`}
                        fill="url(#hatchedBarPattern)"
                        stroke="#527DAA"
                        strokeWidth="1.5"
                        strokeDasharray="3,3"
                        className={`transition-opacity ${isHovered ? 'opacity-100' : 'opacity-85'}`}
                      />
                    </g>
                  )
                })}
              </svg>
            </div>

            {hoveredBar && (
              <div
                className="absolute z-20 -translate-x-1/2 -translate-y-full rounded-xl bg-dark-blue px-3 py-2 text-white shadow-xl pointer-events-none transition-all duration-150"
                style={{
                  left: `calc(3.25rem + (100% - 3.75rem) * (${(40 + (monthlyData.findIndex((m) => m.id === hoveredBar.id)) * 70) / 500}))`,
                  top: `${(getY(hoveredBar.projectedSpend) / 150) * 100}%`,
                  marginTop: '-16px',
                }}
              >
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
                  <Calendar className="h-3 w-3" />
                  <span>{hoveredBar.month}</span>
                  <span className="ml-1 rounded px-1 text-[9px] font-bold bg-primary/30 text-blue-200 uppercase">
                    {hoveredBar.status}
                  </span>
                </div>
                <div className="mt-0.5 text-xs font-bold text-white">
                  {hoveredBar.totalSpendFormatted}
                </div>
                {hoveredBar.status === 'current' && (
                  <div className="text-[10px] text-sky-300 font-medium mt-0.5">
                    Actual: Rp {hoveredBar.actualSpend.toLocaleString('id-ID')} · Projected: {hoveredBar.totalSpendFormatted}
                  </div>
                )}
                <div className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-dark-blue" />
              </div>
            )}
          </div>

          <div className="relative mt-2 pl-13 pr-2 h-5 text-[11px] font-semibold text-slate-600">
            {monthlyData.map((d, index) => {
              const isCurrent = d.status === 'current'
              const xPercent = ((40 + index * 70) / 500) * 100
              const isHovered = hoveredBar?.id === d.id

              return (
                <span
                  key={d.id}
                  style={{ left: `calc(3.25rem + (100% - 3.75rem) * (${xPercent} / 100))` }}
                  className={`absolute -translate-x-1/2 cursor-pointer transition-colors ${
                    isHovered
                      ? 'text-primary font-bold'
                      : isCurrent
                        ? 'font-bold text-dark-blue underline decoration-sky-400 decoration-2 underline-offset-4'
                        : 'text-slate-600'
                  }`}
                  onMouseEnter={() => setHoveredBar(d)}
                  onMouseLeave={() => setHoveredBar(null)}
                >
                  {d.label}
                </span>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}

export default ForecastCard
