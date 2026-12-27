import type { Data, Day, Drill, Meal } from './types'

const KEY = 'qinglv.v1'

// Also works when previewing on a phone over local HTTP.
export function recordId() {
  return crypto.getRandomValues(new Uint32Array(4)).join('-')
}

const drills: Drill[] = [
  { id: 'spine', name: '胸椎伸展 / 泡沫轴', dose: '2组 × 60秒' },
  { id: 'wall', name: '靠墙天使 Wall Slides', dose: '2组 × 12次' },
  { id: 'leg', name: '腰方肌与腘绳肌放松', dose: '每侧 60秒' },
  { id: 'hip', name: '靠墙侧卧髋外展 / 臀中肌激活', dose: '3组 × 15次' },
  { id: 'balance', name: '赤足单腿平衡训练', dose: '每侧 45秒' },
]

export function dateKey(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(n => String(n).padStart(2, '0')).join('-')
}

export function shift(key: string, offset: number) {
  const date = new Date(key + 'T12:00:00')
  date.setDate(date.getDate() + offset)
  return dateKey(date)
}

export function totals(meals: Meal[]) {
  const sum = (field: 'kcal' | 'protein' | 'carbs' | 'fat') =>
    Math.round(meals.reduce((acc, meal) => acc + (meal[field] ?? 0), 0) * 10) / 10
  return { kcal: sum('kcal'), protein: sum('protein'), carbs: sum('carbs'), fat: sum('fat') }
}

export function completion(day?: Day) {
  if (!day?.drills.length) return 0
  return Math.round(100 * day.completed.length / day.drills.length)
}

export function week(days: Data['days'], end: string) {
  return Array.from({ length: 7 }, (_, i) => {
    const date = shift(end, i - 6)
    const day = days[date]
    return { date, weight: day?.weight, ...totals(day?.meals ?? []), posture: completion(day) }
  })
}

function finished(day?: Day) {
  return day && day.drills.length > 0 && day.completed.length === day.drills.length
}

export function streak(days: Data['days'], today: string) {
  // An unfinished day can still be completed, so keep yesterday's streak.
  let key = finished(days[today]) ? today : shift(today, -1)
  let count = 0
  while (finished(days[key])) {
    count++
    key = shift(key, -1)
  }
  return count
}

export function demoData(today: string): Data {
  const days: Data['days'] = {}
  const weights = [66.5, 66.1, 66.3, 65.8, 65.6, 65.9, 65.4]
  weights.forEach((weight, i) => {
    const meals: Meal[] = [
      { id: 'oats', name: '蓝莓燕麦碗', kcal: 320, protein: 16, demo: true },
      { id: 'rice', name: '鸡胸肉糙米饭', kcal: 510, protein: 42, demo: true },
      { id: 'coffee', name: '冰美式', kcal: 10, protein: 0, demo: true },
      { id: 'sandwich', name: '全麦鸡蛋三明治', kcal: 300, protein: 20, demo: true },
    ]
    if (i < 6) meals.push({ id: 'dinner', name: '晚餐', kcal: 420 + 30 * i, protein: 35 + i, demo: true })
    days[shift(today, i - 6)] = {
      weight, meals, drills, demoWeight: true, demoCompleted: true,
      completed: drills.slice(0, [5, 3, 5, 5, 5, 5, 2][i]).map(d => d.id),
    }
  })
  return { version: 1, targets: { kcal: 1800, protein: 140 }, days, drills }
}

export function hasDemo(day: Day) {
  return day.demoWeight || day.demoCompleted || day.meals.some(m => m.demo)
}

export function clearDemo(data: Data): Data {
  const days: Data['days'] = {}
  for (const [key, day] of Object.entries(data.days)) {
    const { demoWeight, demoCompleted, ...rest } = day
    days[key] = {
      ...rest,
      meals: day.meals.filter(m => !m.demo),
      weight: demoWeight ? undefined : day.weight,
      completed: demoCompleted ? [] : day.completed,
    }
  }
  return { ...data, days }
}

const validNumber = (n: unknown, min = 0) =>
  typeof n === 'number' && Number.isFinite(n) && n >= min && n <= 99999 && Math.round(n * 10) === n * 10
const optionalNumber = (n: unknown, min = 0) => n === undefined || validNumber(n, min)
const flag = (value: unknown) => value === undefined || typeof value === 'boolean'
const label = (s: unknown) => typeof s === 'string' && s.trim().length > 0
const unique = (items: { id: string }[]) =>
  items.every(item => label(item.id)) && new Set(items.map(item => item.id)).size === items.length
const validDrills = (list: Drill[]) => Array.isArray(list) && unique(list) &&
  list.every(d => label(d.name) && typeof d.dose === 'string')

function validDay(day: Day) {
  return optionalNumber(day.weight, 0.1) && flag(day.demoWeight) && flag(day.demoCompleted) &&
    Array.isArray(day.meals) && unique(day.meals) &&
    day.meals.every(m => label(m.name) && validNumber(m.kcal) && Number.isInteger(m.kcal) &&
      validNumber(m.protein) && optionalNumber(m.carbs) && optionalNumber(m.fat) && flag(m.demo)) &&
    validDrills(day.drills) && Array.isArray(day.completed) &&
    new Set(day.completed).size === day.completed.length &&
    day.completed.every(id => day.drills.some(d => d.id === id))
}

export function parseBackup(text: string): Data {
  const data: Data = JSON.parse(text)
  const t = data.targets
  if (data.version !== 1 || !validNumber(t.kcal, 1) || !Number.isInteger(t.kcal) ||
    !validNumber(t.protein, 0.1) || !optionalNumber(t.weight, 0.1) || !validDrills(data.drills) ||
    !data.days || typeof data.days !== 'object' || Array.isArray(data.days) ||
    !Object.entries(data.days).every(([key, day]) =>
      /^\d{4}-\d{2}-\d{2}$/.test(key) && shift(key, 0) === key && validDay(day))) {
    throw new Error('备份格式有误')
  }
  return data
}

export function loadData(): Data {
  const saved = localStorage.getItem(KEY)
  return saved === null ? demoData(dateKey()) : parseBackup(saved)
}

export function saveData(data: Data) {
  localStorage.setItem(KEY, JSON.stringify(data))
}
