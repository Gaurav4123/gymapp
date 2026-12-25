import { Chart } from '../components/Chart'
import { ProgressTabs } from '../components/ProgressTabs'
import { TabBar } from '../components/TabBar'
import { describeSets, sessions } from '../lifts/lifts'
import { progress, trained } from '../lifts/progress'
import { liftStore } from '../lifts/store'
import { longDate } from '../dates'
import { nameOf } from '../names'
import { newTarget } from '../plan/plan'
import { usePlan } from '../plan/store'

export function StrengthScreen() {
  const log = liftStore.useValue()
  const plan = usePlan()
  const units = new Map(plan.flatMap((d) => d.weeks.flatMap((w) => w.exercises.map((t) => [t.id, t.unit] as const))))
  const all = trained(log)
  return (
    <div className="progress tabbed" data-plate="blue">
      <ProgressTabs at="strength" />
      <h1>Strength charts</h1>
      <p>{all.length ? 'Tap an exercise to see its line.' : 'No sets yet. Open an exercise, enter the weight and reps, and tap Save set. Its chart then shows up here.'}</p>
      <ul className="strength">
        {all.map((id, i) => {
          const unit = units.get(id) ?? newTarget(id).unit
          const { measure, points } = progress(log, id)
          const [from, to] = [points[0].value, points.at(-1)!.value]
          const word = measure === 'weight' ? 'kg' : unit
          return (
            <li key={id}>
              <details open={i === 0}>
                <summary>
                  <b>{nameOf(id)}</b>
                  <span>{points.length > 1 ? `${from} → ${to} ${word}` : `${to} ${word}`}</span>
                  <small>{points.length > 1 ? `${points.length} dates` : 'Your line starts on the second date'}</small>
                </summary>
                <Chart id={id} points={points} measure={measure} unit={unit} />
                <details className="table">
                  <summary>All dates</summary>
                  <ul>{sessions(log, id).map((s) => <li key={s.day}><b>{longDate(s.day)}</b><span>{describeSets(s.sets, unit)}</span></li>)}</ul>
                </details>
              </details>
            </li>
          )
        })}
      </ul>
      <TabBar at="progress" />
    </div>
  )
}
