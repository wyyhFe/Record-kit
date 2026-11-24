import { describe, expect, it } from 'vitest'

import {
  fallbackText,
  formatAmount,
  formatMonthDay,
  formatSignedAmount,
  formatWeekday,
  formatYearMonth,
  handleTree,
  isToday
} from '../src'

describe('formatAmount', () => {
  it('保留两位小数', () => {
    expect(formatAmount(12.3)).toBe('12.30')
    expect(formatAmount('88')).toBe('88.00')
    expect(formatAmount(null)).toBe('0.00')
    expect(formatAmount(undefined)).toBe('0.00')
    expect(formatAmount(NaN)).toBe('0.00')
  })

  it('千分位', () => {
    expect(formatAmount(1234567.891, true)).toBe('1,234,567.89')
    expect(formatAmount(999, true)).toBe('999.00')
  })
})

describe('formatSignedAmount', () => {
  it('positive 加 +，否则加 -', () => {
    expect(formatSignedAmount(10, true)).toBe('+10.00')
    expect(formatSignedAmount('10', false)).toBe('-10.00')
  })
})

describe('date utils', () => {
  it('formatYearMonth', () => {
    expect(formatYearMonth(new Date(2026, 10, 8))).toBe('2026-11')
  })

  it('formatMonthDay', () => {
    expect(formatMonthDay('2026-11-08')).toBe('11月8日')
    expect(formatMonthDay('bad')).toBe('bad')
    expect(formatMonthDay(null)).toBe('')
  })

  it('formatWeekday', () => {
    // 2026-11-08 是周日
    expect(formatWeekday('2026-11-08')).toBe('周日')
    expect(formatWeekday('not-a-date')).toBe('')
  })

  it('isToday', () => {
    const d = new Date()
    const ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    expect(isToday(ymd)).toBe(true)
    expect(isToday('2000-01-01')).toBe(false)
    expect(isToday(null)).toBe(false)
  })
})

describe('fallbackText', () => {
  it('空值兜底', () => {
    expect(fallbackText('', '无')).toBe('无')
    expect(fallbackText('  ', '无')).toBe('无')
    expect(fallbackText(undefined)).toBe('—')
    expect(fallbackText('内容')).toBe('内容')
  })
})

describe('handleTree', () => {
  interface Row {
    id: number
    parentId: number | null
    name: string
    children?: Row[]
  }

  const rows: Row[] = [
    { id: 1, parentId: null, name: '系统' },
    { id: 2, parentId: null, name: '业务' },
    { id: 11, parentId: 1, name: '用户' },
    { id: 12, parentId: 1, name: '菜单' },
    { id: 111, parentId: 11, name: '角色' }
  ]

  it('扁平列表转树', () => {
    const tree = handleTree(rows)
    expect(tree).toHaveLength(2)
    expect(tree[0].children).toHaveLength(2)
    expect(tree[0].children![0].children).toHaveLength(1)
    expect(tree[0].children![0].children![0].name).toBe('角色')
  })

  it('自定义字段名', () => {
    const custom = [
      { key: 'a', pid: null },
      { key: 'b', pid: 'a' }
    ] as any[]
    const tree = handleTree(custom, 'key', 'pid')
    expect(tree).toHaveLength(1)
    expect(tree[0].children).toHaveLength(1)
  })
})
