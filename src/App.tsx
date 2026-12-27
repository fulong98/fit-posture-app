import { useEffect, useRef, useState } from 'react'
import { CalendarDays, House, PersonStanding, Settings2, X } from 'lucide-react'
import { clearDemo, dateKey, demoData, hasDemo, loadData, saveData, streak, week } from './storage'
import type { Data, Day, UpdateDay } from './types'
import TodayTab from './components/TodayTab'
import PostureTab from './components/PostureTab'
import SettingsTab from './components/SettingsTab'

const tabs = [
  { label: '今日总览', icon: House },
  { label: '体态矫正', icon: PersonStanding },
  { label: '设置与数据', icon: Settings2 },
]

function initialState() {
  try {
    return { data: loadData(), blocked: false }
  } catch {
    return { data: clearDemo(demoData(dateKey())), blocked: true }
  }
}

export default function App() {
  const [initial] = useState(initialState)
  const [data, setData] = useState(initial.data)
  const [blocked, setBlocked] = useState(initial.blocked)
  const [saveFailed, setSaveFailed] = useState(false)
  const [tab, setTab] = useState(0)
  const [today, setToday] = useState(() => dateKey())
  const [message, setMessage] = useState('')
  const timeout = useRef<number>(undefined)
  const day: Day = data.days[today] ?? { meals: [], completed: [], drills: data.drills }
  const rows = week(data.days, today)

  useEffect(() => {
    const refresh = () => setToday(dateKey())
    const interval = window.setInterval(refresh, 1000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])

  useEffect(() => {
    if (blocked) return
    try {
      saveData(data)
      setSaveFailed(false)
    } catch {
      setSaveFailed(true)
    }
  }, [data, blocked])

  function notify(text: string) {
    setMessage(text)
    window.clearTimeout(timeout.current)
    timeout.current = window.setTimeout(() => setMessage(''), 2200)
  }

  const update: UpdateDay = changes => {
    const record = { ...day, ...changes }
    setData({ ...data, drills: record.drills, days: { ...data.days, [today]: record } })
  }

  function replace(next: Data) {
    if (blocked && next.days !== data.days) setBlocked(false)
    setData(next)
  }

  const date = new Date(today + 'T12:00:00')
  return <>
    <main>
      <header className="spread">
        <div className="heading">
          <img src="./icon.svg" width="38" height="38" alt="轻律" />
          <h1>{tabs[tab].label}</h1>
          {Object.values(data.days).some(hasDemo) &&
            <button className="demo" aria-label="清除示例数据" onClick={() => {
              if (confirm('清除示例饮食、体重和打卡记录？你已添加的记录和目标会保留。')) setData(clearDemo(data))
            }}>示例<span>数据</span><X size={13} /></button>}
        </div>
        <time dateTime={today}><CalendarDays size={17} />{date.getMonth() + 1}月{date.getDate()}日 <span>周{'日一二三四五六'[date.getDay()]}</span></time>
      </header>
      {blocked && <p role="alert">原有数据无法读取，已暂停保存。可从设置导入备份或重置示例。</p>}
      {saveFailed && <p role="alert">本地保存失败，请立即导出 JSON 备份。</p>}
      {tab === 0 && <TodayTab key={today} day={day} rows={rows} update={update} targets={data.targets}
        setTargets={targets => setData({ ...data, targets })} notify={notify} />}
      <div hidden={tab !== 1}>
        <PostureTab key={today} day={day} update={update} streak={streak(data.days, today)} />
      </div>
      {tab === 2 && <SettingsTab data={data} rows={rows} today={today} replace={replace} notify={notify} />}
    </main>
    {message && <div className="toast" role="status">{message}</div>}
    <nav aria-label="主导航">{tabs.map(({ label, icon: Icon }, i) =>
      <button key={label} aria-current={tab === i ? 'page' : undefined} onClick={() => {
        setTab(i)
        setMessage('')
        window.scrollTo(0, 0)
      }}><Icon size={23} strokeWidth={tab === i ? 2.4 : 1.9} />{label}</button>
    )}</nav>
  </>
}
