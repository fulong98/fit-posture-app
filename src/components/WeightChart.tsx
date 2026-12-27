import type { week } from '../storage'

export default function WeightChart({ rows }: { rows: ReturnType<typeof week> }) {
  const values = rows.flatMap(row => row.weight ?? [])
  if (!values.length) return <div className="empty-chart">暂无近 7 天记录</div>
  const min = Math.min(...values)
  const range = Math.max(...values) - min
  const points = rows.flatMap(({ weight, date }, index) => weight === undefined ? [] : [{
    x: 6 + index * 40, y: range ? 45 - 37 * (weight - min) / range : 26, date, weight,
  }])
  let line = 'M' + points[0].x + ' ' + points[0].y
  for (let i = 1; i < points.length; i++) {
    const a = points[i-1], b = points[i]
    const dx = (b.x - a.x) * 0.42
    line += ` C${a.x + dx} ${a.y} ${b.x - dx} ${b.y} ${b.x} ${b.y}`
  }
  return <div className="trend">
    <svg viewBox="0 0 252 58" preserveAspectRatio="none" role="img"
      aria-label={'近七天体重（千克）' + points.map(p => p.date + ' ' + p.weight).join('，')}>
      <defs><linearGradient id="mint" x2="0" y2="1">
        <stop stopColor="#31c9a4" stopOpacity=".25" />
        <stop offset="1" stopColor="#31c9a4" stopOpacity=".01" />
      </linearGradient></defs>
      <path d={line + ` V58 H${points[0].x} Z`} fill="url(#mint)" />
      <path d={line} fill="none" stroke="currentColor" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
      {points.map(({x, y, date, weight}) =>
        <circle key={date} cx={x} cy={y} r={date === rows[6].date ? 4.5 : 3}
          stroke="currentColor" strokeWidth="2" fill={date === rows[6].date ? 'currentColor' : 'white'}>
          <title>{date} · {weight.toFixed(1)} kg</title>
        </circle>)}
    </svg>
    <div className="spread">{rows.map(({date}) => <span key={date}>{Number(date.slice(-2))}</span>)}</div>
  </div>
}
