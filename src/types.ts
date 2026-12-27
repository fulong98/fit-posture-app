export type Meal = {
  id: string
  name: string
  kcal: number
  protein: number
  carbs?: number
  fat?: number
  demo?: boolean
}

export type Drill = { id: string; name: string; dose: string }
export type Day = {
  meals: Meal[]
  weight?: number
  drills: Drill[]
  completed: string[]
  demoWeight?: boolean
  demoCompleted?: boolean
}

export type Targets = { kcal: number; protein: number; weight?: number }
export type Data = {
  version: 1
  targets: Targets
  drills: Drill[]
  days: Record<string, Day>
}

export type UpdateDay = (changes: Partial<Day>) => void
