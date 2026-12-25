import { type PointerEvent, useState } from 'react'
import { describeSets, perDumbbell } from '../lifts/lifts'
import { type Point, scale } from '../lifts/progress'
import { dateOf } from '../protein/protein'

const W = 358
const H = 168
const [left, right, top, bottom] = [36, 12, 12, 26]
const short = (day: string) => dateOf(day).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
const full = (day: string) => dateOf(day).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })

/** One line over time. Tap it, or use the arrow keys, to read a date. */
export function Chart({ id, points, measure, unit }: { id: string; points: Point[]; measure: 'weight' | 'count'; unit: string }) {
  const [picked, setPicked] = useState<number | null>(null)
  const at = Math.min(picked ?? points.length - 1, points.length - 1)
  const steps = scale(points.map((p) => p.value))
  const times = points.map((p) => dateOf(p.day).getTime())
  const [first, last] = [times[0], times.at(-1)!]
  const x = (i: number) => left + 4 + ((times[i] - first) / (last - first || 1)) * (W - left - right - 4)
  const y = (v: number) => top + ((steps.at(-1)! - v) / (steps.at(-1)! - steps[0])) * (H - top - bottom)
  const title = measure === 'weight' ? `Heaviest weight${perDumbbell(id) ? ' per dumbbell' : ''} (kg)` : unit === 'reps' ? 'Most reps in a set' : unit === 'min' ? 'Longest time (minutes)' : 'Longest set (seconds)'

  const find = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const want = ((event.clientX - box.left) / box.width) * W
    let best = 0
    points.forEach((_, i) => {
      if (Math.abs(x(i) - want) < Math.abs(x(best) - want)) best = i
    })
    setPicked(best)
  }
  const p = points[at]

  return (
    <div className="chart" role="group" aria-label={`${title}, ${points.length} ${points.length === 1 ? 'date' : 'dates'}. Use the arrow keys to read them.`} tabIndex={0} onKeyDown={(event) => {
      const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
      if (!by) return
      event.preventDefault()
      setPicked(Math.max(0, Math.min(points.length - 1, at + by)))
    }}>
      <p className="title">{title}</p>
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" onPointerDown={find} onPointerMove={find}>
        {steps.map((v) => (
          <g key={v}>
            <path className="grid" d={`M${left} ${y(v)}H${W - right + 4}`} />
            <text x={left - 8} y={y(v) + 4} textAnchor="end">{v}</text>
          </g>
        ))}
        <text x={left} y={H - 6}>{short(points[0].day)}</text>
        {points.length > 1 && <text x={W - right + 4} y={H - 6} textAnchor="end">{short(points.at(-1)!.day)}</text>}
        {picked !== null && <path className="cross" d={`M${x(at)} ${top}V${H - bottom}`} />}
        <path className="curve" d={points.map((q, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(q.value).toFixed(1)}`).join('')} />
        {points.map((q, i) => (i === at || points.length <= 16) && <circle key={q.day} cx={x(i)} cy={y(q.value)} r={i === at ? 6 : 4} />)}
      </svg>
      <p className="point" aria-live="polite"><b>{describeSets(p.sets, unit)}</b><span>{full(p.day)}</span></p>
    </div>
  )
}
