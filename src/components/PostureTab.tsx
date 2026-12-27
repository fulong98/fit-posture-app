import { useEffect, useState } from 'react'
import { Check, ClipboardCheck, Flame, Pause, Pencil, Play, Plus, RotateCcw, Timer, Trash2, X } from 'lucide-react'
import { completion, recordId } from '../storage'
import type { Day, Drill, UpdateDay } from '../types'

function Countdown() {
  const [duration, setDuration] = useState(60)
  const [remaining, setRemaining] = useState(60000)
  const [deadline, setDeadline] = useState<number>()
  useEffect(() => {
    if (!deadline) return
    const tick = () => {
      const ms = Math.max(0, deadline - Date.now())
      setRemaining(ms)
      if (!ms) setDeadline(undefined)
    }
    const timer = window.setInterval(tick, 100)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [deadline])

  function reset(seconds: number) {
    setDeadline(undefined)
    setDuration(seconds)
    setRemaining(seconds * 1000)
  }
  function toggle() {
    if (deadline) {
      setRemaining(Math.max(0, deadline - Date.now()))
      setDeadline(undefined)
    } else {
      const ms = remaining || duration * 1000
      setRemaining(ms)
      setDeadline(Date.now() + ms)
    }
  }
  const seconds = Math.ceil(remaining / 1000)
  return <section className="card timer">
    <h2><Timer />训练计时器</h2>
    <div className="ring">
      <svg viewBox="0 0 180 180" aria-hidden>
        <circle cx="90" cy="90" r="83" stroke="#eaf0ff" />
        <circle cx="90" cy="90" r="83" pathLength="1" stroke="currentColor" strokeLinecap="round"
          strokeDasharray="1" strokeDashoffset={1 - remaining / (duration * 1000)} />
      </svg>
      <div role="timer">{seconds === 60 ? '01:00' : '00:' + String(seconds).padStart(2, '0')}</div>
      <small role="status">{!remaining ? '计时结束' : deadline ? '计时中' : remaining < duration * 1000 ? '已暂停' : '准备开始'}</small>
    </div>
    <div className="options">
      {[30, 45, 60].map(n => <button key={n} aria-pressed={n === duration} onClick={() => reset(n)}>{n} 秒</button>)}
    </div>
    <div className="pair">
      <button className="primary" onClick={toggle}>{deadline ? <Pause size={17} /> : <Play size={17} />}{deadline ? '暂停' : remaining && remaining < duration * 1000 ? '继续' : '开始'}</button>
      <button className="secondary" onClick={() => reset(duration)}><RotateCcw size={17} />重置</button>
    </div>
  </section>
}

function DrillList({ day, update, streak }: { day: Day; update: UpdateDay; streak: number }) {
  const [edit, setEdit] = useState<Drill>()
  const { drills, completed } = day
  const progress = completion(day)
  return <section className="card drills">
    <div className="spread">
      <h2><ClipboardCheck />每日训练</h2>
      <span className="streak"><Flame size={16} />连续 {streak} 天</span>
    </div>
    <div className="spread details"><span>已完成 {completed.length} / {drills.length} 项</span><b>{progress}%</b></div>
    <progress aria-label="训练完成进度" value={progress} max="100" />
    <ul>{drills.map(d => {
      const done = completed.includes(d.id)
      return <li key={d.id}>
        <button className="check grow" aria-pressed={done} onClick={() => update({
          completed: done ? completed.filter(id => id !== d.id) : [...completed, d.id],
          demoCompleted: false,
        })}>
          <span className="box">{done && <Check size={16} strokeWidth={3} />}</span>
          <span><strong>{d.name}</strong><small>{d.dose}</small></span>
        </button>
        <button className="icon-btn" aria-label={'编辑' + d.name} onClick={() => setEdit(d)}><Pencil size={16} /></button>
        <button className="icon-btn trash" aria-label={'删除' + d.name} onClick={() => {
          update({ drills: drills.filter(item => item.id !== d.id), completed: completed.filter(id => id !== d.id) })
          if (edit?.id === d.id) setEdit(undefined)
        }}><Trash2 size={17} /></button>
      </li>
    })}</ul>
    {edit ? <form key={edit.id} className="stack" onSubmit={e => {
      e.preventDefault()
      const fields = new FormData(e.currentTarget)
      const drill = { id: edit.id || recordId(), name: String(fields.get('name')).trim(), dose: String(fields.get('dose')).trim() }
      update({ drills: edit.id ? drills.map(d => d.id === drill.id ? drill : d) : [...drills, drill] })
      setEdit(undefined)
    }}>
      <div className="spread"><strong>{edit.id ? '编辑动作' : '添加动作'}</strong>
        <button type="button" aria-label="取消" className="icon-btn" onClick={() => setEdit(undefined)}><X size={18} /></button>
      </div>
      <input autoFocus name="name" aria-label="动作名称" placeholder="动作名称" defaultValue={edit.name} maxLength={60} required pattern=".*\S.*" />
      <input name="dose" aria-label="组数与时长" placeholder="组数与时长（选填）" defaultValue={edit.dose} maxLength={60} />
      <button className="primary">保存动作</button>
    </form> : <button className="secondary full" onClick={() => setEdit({ id: '', name: '', dose: '' })}><Plus size={18} />添加动作</button>}
  </section>
}

export default function PostureTab(props: Parameters<typeof DrillList>[0]) {
  return <div className="columns posture">
    <DrillList {...props} />
    <Countdown />
  </div>
}
