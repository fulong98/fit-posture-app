import { useRef } from 'react'
import { ChartNoAxesColumn, Database, Download, RotateCcw, Target, Upload } from 'lucide-react'
import { demoData, parseBackup, type week } from '../storage'
import type { Data } from '../types'

interface Props {
  data: Data
  rows: ReturnType<typeof week>
  today: string
  replace: (data: Data) => void
  notify: (message: string) => void
}

export default function SettingsTab({ data, rows, today, replace, notify }: Props) {
  const file = useRef<HTMLInputElement>(null)
  const { targets } = data
  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'qinglv-' + today + '.json'
    anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 30000)
  }

  async function restore(selected: File) {
    try {
      const backup = parseBackup(await selected.text())
      if (confirm('导入将覆盖所有本地记录和目标。确定继续吗？')) {
        replace(backup)
        notify('已导入备份')
      }
    } catch {
      notify('导入失败，请选择有效的轻律 JSON 备份')
    }
  }

  return <div className="columns settings">
    <div className="group">
      <section className="card">
        <h2><Target />每日目标</h2>
        <form className="stack" key={JSON.stringify(targets)} onSubmit={e => {
          e.preventDefault()
          const fields = new FormData(e.currentTarget)
          replace({ ...data, targets: {
            kcal: Number(fields.get('kcal')), protein: Number(fields.get('protein')),
            weight: Number(fields.get('weight')) || undefined,
          } })
          notify('已更新目标')
        }}>
          <label>热量 (kcal)<input name="kcal" defaultValue={targets.kcal} type="number" inputMode="numeric" min="1" max="99999" required /></label>
          <label>蛋白质 (g)<input name="protein" defaultValue={targets.protein} type="number" inputMode="decimal" step=".1" min=".1" max="99999" required /></label>
          <label>目标体重 (kg)<input name="weight" defaultValue={targets.weight?.toFixed(1)} placeholder="选填" type="number" inputMode="decimal" step=".1" min=".1" max="99999" /></label>
          <button className="primary">保存目标</button>
        </form>
      </section>
      <section className="card backup">
        <h2><Database />数据管理</h2>
        <p>记录只保存在当前浏览器，清理前请导出备份。</p>
        <div className="pair">
          <button className="secondary" onClick={download}><Download size={17} />导出 JSON</button>
          <button className="secondary" onClick={() => file.current?.click()}><Upload size={17} />导入 JSON</button>
        </div>
        <input type="file" hidden accept=".json,application/json" ref={file} onChange={e => {
          const selected = e.target.files?.[0]
          if (selected) void restore(selected)
          e.target.value = ''
        }} />
        <button className="link reset" onClick={() => {
          if (confirm('将删除所有当前记录和自定义目标，并恢复七天示例数据。确定重置吗？')) {
            replace(demoData(today))
            notify('已重置为示例数据')
          }
        }}><RotateCcw size={15} />重置示例数据</button>
      </section>
    </div>
    <section className="card summary">
      <h2><ChartNoAxesColumn />近 7 天概览</h2>
      <table>
        <thead><tr><th>日期</th><th>体重<small>kg</small></th><th>热量<small>kcal</small></th><th>蛋白质<small>g</small></th><th>体态<small>完成率</small></th></tr></thead>
        <tbody>{rows.slice().reverse().map(row => <tr key={row.date}>
          <td>{row.date.slice(5).replace('-', '/')}</td><td>{row.weight?.toFixed(1) ?? '—'}</td>
          <td>{row.kcal}</td><td>{row.protein}</td><td>{row.posture}%</td>
        </tr>)}</tbody>
      </table>
    </section>
  </div>
}
