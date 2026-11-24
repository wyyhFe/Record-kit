/**
 * 展示格式化工具（零依赖、纯函数）
 *
 * 金额、日期、时间、相对日期的展示格式化，来自 lifeRecord 三端沉淀。
 */

const pad = (n: number): string => String(n).padStart(2, '0')

/** 金额：保留两位小数；千分位可选 */
export function formatAmount(
  value: number | string | null | undefined,
  thousands = false
): string {
  const num = typeof value === 'string' ? Number(value) : (value ?? 0)
  if (!Number.isFinite(num)) {
    return '0.00'
  }
  const fixed = num.toFixed(2)
  if (!thousands) {
    return fixed
  }
  const [int, dot] = fixed.split('.')
  return `${int.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${dot}`
}

/** 带符号金额：positive 为 true 时加 `+`，否则加 `-` */
export function formatSignedAmount(
  value: number | string | null | undefined,
  positive: boolean
): string {
  const text = formatAmount(value)
  return positive ? `+${text}` : `-${text}`
}

/** Date → 'YYYY-MM-DD' */
export function formatDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Date → 'YYYY-MM' */
export function formatYearMonth(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`
}

/** Date → 'YYYY-MM-DD HH:mm' */
export function formatDateTime(date: Date): string {
  return `${formatDate(date)} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** 时间字符串 → 'MM-DD HH:mm'（同年省略年份，跨年保留） */
export function formatShortDateTime(input: string | undefined | null): string {
  if (!input) {
    return ''
  }
  const date = new Date(input)
  if (Number.isNaN(date.getTime())) {
    return input
  }
  const now = new Date()
  const sameYear = date.getFullYear() === now.getFullYear()
  return sameYear
    ? `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
    : `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** 时间字符串 → 'HH:mm'（无法解析时截取 `T` 后两位） */
export function formatTime(input: string | undefined | null): string {
  if (!input) {
    return ''
  }
  const date = new Date(input)
  if (Number.isNaN(date.getTime())) {
    return input.length >= 16 ? input.slice(11, 16) : input
  }
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** 'YYYY-MM-DD' → 今天相对描述（今天 / 昨天 / 原样日期） */
export function formatRelativeDate(input: string | undefined | null): string {
  if (!input) {
    return ''
  }
  const today = formatDate(new Date())
  if (input === today) {
    return '今天'
  }
  const yesterday = formatDate(new Date(Date.now() - 86_400_000))
  if (input === yesterday) {
    return '昨天'
  }
  return input
}

/** 'YYYY-MM-DD' → '11月8日' */
export function formatMonthDay(input: string | undefined | null): string {
  if (!input) {
    return ''
  }
  const [, month, day] = input.split('-')
  if (!month || !day) {
    return input
  }
  return `${Number(month)}月${Number(day)}日`
}

const WEEKDAY_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

/** 'YYYY-MM-DD' → '周五' */
export function formatWeekday(input: string | undefined | null): string {
  if (!input) {
    return ''
  }
  const date = new Date(`${input.slice(0, 10)}T00:00:00`)
  if (Number.isNaN(date.getTime())) {
    return ''
  }
  return WEEKDAY_LABELS[date.getDay()] ?? ''
}

/** 'YYYY-MM-DD' 是否今天 */
export function isToday(input: string | undefined | null): boolean {
  return Boolean(input) && input?.slice(0, 10) === formatDate(new Date())
}

/** 空值兜底：空串/undefined/null → fallback（默认 '—'） */
export function fallbackText(
  value: string | undefined | null,
  fallback = '—'
): string {
  return value && value.trim() !== '' ? value : fallback
}
