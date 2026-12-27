import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ChevronDown, CirclePlus, Drumstick, Flame, Pencil, Plus, Scale, Trash2, Utensils, X, type LucideIcon } from 'lucide-react'
import type { Day, Meal, Targets, UpdateDay } from '../types'
import { recordId, totals, type week } from '../storage'
import WeightChart from './WeightChart'

const presets = [
  { name: '乳清蛋白', portion: '1勺', kcal: 120, protein: 24, art: 'shake' },
  { name: '水煮蛋', portion: '2颗', kcal: 140, protein: 12, art: 'egg' },
  { name: '鸡胸肉', portion: '150g', kcal: 240, protein: 45, art: 'chicken' },
  { name: '冰美式', portion: '1杯', kcal: 10, protein: 0, art: 'coffee' },
]

function MealArt({ name }: { name: string }) {
  const art = presets.find(item => name.startsWith(item.name))?.art
  const food = name.includes('燕麦') ? '🥣' : name.includes('饭') ? '🍱' : name.includes('三明治') ? '🥪' : '🥗'
  return <span className={'thumbnail ' + (art ?? 'other')} aria-hidden>
    {art && !name.includes('饭') ? <img src={'./' + art + '.svg'} alt="" /> : food}
  </span>
}

function MetricTitle({ icon: Icon, title, edit, onEdit }: {
  icon: LucideIcon; title: string; edit: string; onEdit: () => void
}) {
  return <div className="spread">
    <h2><span className="metric-icon"><Icon size={19} /></span>{title}</h2>
    <button className="icon-btn" onClick={onEdit} aria-label={edit}><Pencil size={16} /></button>
  </div>
}

function MealForm({ add }: { add: (meal: Omit<Meal, 'id'>) => void }) {
  const [more, setMore] = useState(false)
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    add({
      name: String(form.get('name')).trim(),
      kcal: Number(form.get('kcal')), protein: Number(form.get('protein')),
      carbs: form.get('carbs') ? Number(form.get('carbs')) : undefined,
      fat: form.get('fat') ? Number(form.get('fat')) : undefined,
    })
    event.currentTarget.reset()
    setMore(false)
  }
  return <section className="card add">
    <h2><CirclePlus />快速添加</h2>
    <div className="presets">
      {presets.map(({name, portion, kcal, protein, art}) =>
        <button key={name} className={art} onClick={() => add({ name: name + ' ' + portion, kcal, protein })}
          aria-label={`添加${name}${portion}，${kcal} 千卡，蛋白质 ${protein} 克`}>
          <img src={'./' + art + '.svg'} alt="" />
          <strong>{name}</strong><small>{portion} · {kcal} kcal</small>
        </button>)}
    </div>
    <form onSubmit={submit} className="stack">
      <div className="spread">
        <strong>自定义饮食</strong>
        <button type="button" className="link" aria-expanded={more} onClick={() => setMore(!more)}>
          {more ? '收起' : '碳水与脂肪'}<ChevronDown size={15} />
        </button>
      </div>
      <input name="name" placeholder="食物名称" aria-label="食物名称" required pattern=".*\S.*" maxLength={60} />
      <div className="pair">
        <input name="kcal" placeholder="热量 (kcal)" aria-label="热量 (kcal)" type="number" inputMode="numeric" min="0" max="99999" required />
        <input name="protein" placeholder="蛋白质 (g)" aria-label="蛋白质 (g)" type="number" inputMode="decimal" min="0" max="99999" step=".1" required />
      </div>
      {more && <div className="pair">
        <input name="carbs" aria-label="碳水 (g)" placeholder="碳水 (g) · 选填" type="number" inputMode="decimal" min="0" max="99999" step=".1" />
        <input name="fat" aria-label="脂肪 (g)" placeholder="脂肪 (g) · 选填" type="number" inputMode="decimal" min="0" max="99999" step=".1" />
      </div>}
      <button className="primary"><Plus size={19} />添加记录</button>
    </form>
  </section>
}

interface Props {
  day: Day
  rows: ReturnType<typeof week>
  update: UpdateDay
  targets: Targets
  setTargets: (targets: Targets) => void
  notify: (message: string) => void
}

const format = (n: number) => n.toLocaleString('zh-CN')
const fields = { kcal: '每日热量目标 (kcal)', protein: '每日蛋白质目标 (g)', weight: '今日体重 (kg)' }

export default function TodayTab({ day, rows, update, targets, setTargets, notify }: Props) {
  const [edit, setEdit] = useState<keyof Targets>()
  const modal = useRef<HTMLDialogElement>(null)
  useEffect(() => { if (edit) modal.current?.showModal() }, [edit])

  const { kcal, protein } = totals(day.meals)
  const remaining = targets.kcal - kcal
  const need = Math.round((targets.protein - protein) * 10) / 10
  const previous = rows[5].weight
  const delta = previous && day.weight ? Number((day.weight - previous).toFixed(1)) : 0

  function add(meal: Omit<Meal, 'id'>) {
    update({ meals: [{ ...meal, id: recordId() }, ...day.meals] })
    notify('已添加 ' + meal.name)
  }

  return <>
    <div className="metrics">
      <section className="card metric energy">
        <MetricTitle title={remaining < 0 ? '超出热量' : '剩余热量'} icon={Flame} edit="修改热量目标" onEdit={() => setEdit('kcal')} />
        <div className="measure">{format(Math.abs(remaining))}<span>kcal</span></div>
        <progress aria-label="热量摄入" value={kcal} max={targets.kcal} />
        <div className="spread details"><span>已摄入 {format(kcal)}</span><span>目标 {format(targets.kcal)} kcal</span></div>
      </section>
      <section className="card metric protein">
        <MetricTitle title="蛋白质" icon={Drumstick} edit="修改蛋白质目标" onEdit={() => setEdit('protein')} />
        <div className="measure">{format(protein)}<span>/ {targets.protein} g</span></div>
        <progress aria-label="蛋白质摄入" value={protein} max={targets.protein} />
        <div className="spread details"><span>{need > 0 ? '还需 ' + need + ' g' : '已达标'}</span><b>{Math.round(protein / targets.protein * 100)}%</b></div>
      </section>
      <section className="card metric weight">
        <MetricTitle title="今日体重" icon={Scale} edit="记录体重" onEdit={() => setEdit('weight')} />
        <button className="measure" onClick={() => setEdit('weight')}>
          {day.weight?.toFixed(1) ?? '—'}<span>kg</span>
          {!!delta && <small>{delta < 0 ? '↓' : '↑'} {Math.abs(delta).toFixed(1)}</small>}
        </button>
        <WeightChart rows={rows} />
      </section>
    </div>
    <div className="columns">
      <MealForm add={add} />
      <section className="card log">
        <div className="spread">
          <h2><Utensils />今日饮食<span className="count">{day.meals.length}</span></h2>
          <span className="total">{format(kcal)} kcal</span>
        </div>
        {!day.meals.length && <p className="empty">今天还没有饮食记录</p>}
        <ul>{day.meals.map(meal => <li key={meal.id}>
          <MealArt name={meal.name} />
          <div className="grow">
            <strong>{meal.name}</strong>
            <small>蛋白质 {meal.protein} g{meal.carbs !== undefined && ' · 碳水 ' + meal.carbs + ' g'}{meal.fat !== undefined && ' · 脂肪 ' + meal.fat + ' g'}</small>
          </div>
          <span className="calories">{format(meal.kcal)} <span>kcal</span></span>
          <button aria-label={'删除' + meal.name} className="icon-btn trash" onClick={() => update({ meals: day.meals.filter(m => m.id !== meal.id) })}>
            <Trash2 size={17} />
          </button>
        </li>)}</ul>
      </section>
    </div>
    <dialog ref={modal} onClose={() => setEdit(undefined)} aria-labelledby="edit-label">
      {edit && <form className="stack" onSubmit={e => {
        e.preventDefault()
        const value = Number(new FormData(e.currentTarget).get('amount'))
        if (edit === 'weight') update({ weight: value || undefined, demoWeight: false })
        else setTargets({ ...targets, [edit]: value })
        modal.current?.close()
      }}>
        <div className="spread">
          <h2 id="edit-label">{fields[edit]}</h2>
          <button type="button" className="icon-btn" aria-label="关闭" onClick={() => modal.current?.close()}><X size={20} /></button>
        </div>
        <input autoFocus onFocus={e => e.target.select()} name="amount" type="number" aria-labelledby="edit-label"
          inputMode={edit === 'kcal' ? 'numeric' : 'decimal'} required={edit !== 'weight'}
          defaultValue={edit === 'weight' ? day.weight?.toFixed(1) : targets[edit]}
          min={edit === 'kcal' ? 1 : 0.1} max="99999" step={edit === 'kcal' ? 1 : 0.1} />
        <button className="primary">保存</button>
      </form>}
    </dialog>
  </>
}
