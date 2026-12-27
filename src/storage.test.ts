import { describe, it, expect } from 'vitest'
import { clearDemo, demoData, parseBackup, streak, totals, week } from './storage'
import type { Day } from './types'

const done: Day = {
  meals: [], drills: [{ id: 'a', name: '平衡', dose: '45秒' }], completed: ['a'],
}
const meal = { id: 'a', name: '鸡蛋', kcal: 70, protein: 6.1, fat: 5 }

describe('每日记录', () => {
  it('合计热量与三大营养素，允许缺失选填项', () => {
    expect(totals([meal, { id: 'b', name: '牛奶', kcal: 100, protein: 8.2, carbs: 10 }]))
      .toEqual({ kcal: 170, protein: 14.3, fat: 5, carbs: 10 })
    expect(totals([])).toEqual({ kcal: 0, protein: 0, carbs: 0, fat: 0 })
  })
  it('七日趋势跨闰日、保留缺失值、排除区间外记录', () => {
    const rows = week({
      '2024-02-24': { ...done, weight: 75 },
      '2024-02-29': { ...done, weight: 70.3, meals: [meal] },
      '2024-03-02': { ...done, weight: 70 },
    }, '2024-03-02')
    expect(rows.map(r => r.date.slice(5))).toEqual(['02-25', '02-26', '02-27', '02-28', '02-29', '03-01', '03-02'])
    expect(rows.map(r => r.weight)).toEqual([undefined, undefined, undefined, undefined, 70.3, undefined, 70])
    expect(rows[4]).toMatchObject({ kcal: 70, protein: 6.1, posture: 100 })
  })
  it('今日完成前保留昨日连续天数，跨年计算，遇到空缺停止', () => {
    const days = { '2025-12-28': done, '2025-12-30': done, '2025-12-31': done }
    expect(streak(days, '2026-01-01')).toBe(2)
    expect(streak({ ...days, '2026-01-01': done }, '2026-01-01')).toBe(3)
    expect(streak(days, '2026-01-02')).toBe(0)
  })
  it('空清单和未完成日不计入连续天数', () => {
    expect(streak({ '2026-01-01': { ...done, drills: [], completed: [] },
      '2026-01-02': { ...done, completed: [] } }, '2026-01-02')).toBe(0)
  })
  it('备份可往返，拒绝无效目标及重复打卡', () => {
    const data = demoData('2026-01-01')
    expect(parseBackup(JSON.stringify(data))).toEqual(data)
    expect(() => parseBackup(JSON.stringify({ ...data, targets: { kcal: 0, protein: 140 } }))).toThrow()
    data.days['2026-01-01'].completed.push('wall')
    expect(() => parseBackup(JSON.stringify(data))).toThrow()
  })
  it('清除示例保留新增饮食与用户体重', () => {
    const data = demoData('2026-01-01')
    const day = data.days['2026-01-01']
    day.meals.push(meal)
    day.demoWeight = false
    day.weight = 61.3
    expect(clearDemo(data).days['2026-01-01']).toMatchObject({ meals: [meal], weight: 61.3 })
  })
})
