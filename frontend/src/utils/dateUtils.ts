import {
  parseISO,
  isValid,
  format,
  differenceInCalendarDays,
  isToday,
  isYesterday,
  addDays,
} from 'date-fns'

export const parseAnyDate = (dateVal?: string | Date | null): Date | null => {
  if (!dateVal) return null
  if (dateVal instanceof Date) {
    return isValid(dateVal) ? dateVal : null
  }
  const str = String(dateVal).trim()
  if (!str) return null

  const parsed = parseISO(str)
  if (isValid(parsed)) return parsed

  const fallback = new Date(str)
  return isValid(fallback) ? fallback : null
}

export const formatDateDisplay = (dateVal?: string | Date | null): string => {
  const d = parseAnyDate(dateVal)
  if (!d) return '—'
  return format(d, 'd MMM yyyy')
}

export const getRelativeDaysDiff = (dateVal?: string | Date | null): number | null => {
  const d = parseAnyDate(dateVal)
  if (!d) return null
  return differenceInCalendarDays(d, new Date())
}

export const getRelativeDaysText = (dateVal?: string | Date | null): string => {
  const diff = getRelativeDaysDiff(dateVal)
  if (diff === null) return ''
  if (diff === 0) return 'today'
  if (diff === 1) return 'in 1 day'
  if (diff > 1) return `in ${diff} days`
  if (diff === -1) return 'yesterday'
  return `${Math.abs(diff)} days ago`
}

export const formatDateWithRelative = (dateVal?: string | Date | null): string => {
  const formatted = formatDateDisplay(dateVal)
  if (formatted === '—') return '—'
  const rel = getRelativeDaysText(dateVal)
  return rel ? `${formatted} (${rel})` : formatted
}

export const formatDateTimeDisplay = (dateVal?: string | Date | null): string => {
  const d = parseAnyDate(dateVal)
  if (!d) return '—'
  return format(d, 'd MMM yyyy, HH:mm')
}

export const formatFriendlyActivityTime = (dateVal?: string | Date | null): string => {
  const d = parseAnyDate(dateVal)
  if (!d) return '—'

  const timeStr = format(d, 'HH:mm')
  if (isToday(d)) return `Today, ${timeStr}`
  if (isYesterday(d)) return `Yesterday, ${timeStr}`

  const isCurrentYear = d.getFullYear() === new Date().getFullYear()
  return isCurrentYear
    ? `${format(d, 'd MMM')}, ${timeStr}`
    : `${format(d, 'd MMM yyyy')}, ${timeStr}`
}

export const computeFutureDate = (days: number): Date => {
  return addDays(new Date(), days)
}
