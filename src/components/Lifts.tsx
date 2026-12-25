import { exercise } from '../data'
import { setsOn } from '../lifts/lifts'
import { liftStore } from '../lifts/store'
import { amount, finisherStart, type Target, type Workout } from '../plan/plan'

export function finish(all: Target[]) {
  const cardio = all.some((e) => e.unit === 'min')
  const abs = all.slice(finisherStart(all)).some((e) => e.unit !== 'min')
  return [abs && 'abs', cardio && 'cardio'].filter(Boolean).join(' and ')
}

/** The exercises of a workout, in order. Each one opens its own screen. */
export function Lifts({ workout }: { workout: Workout }) {
  const log = liftStore.useValue()
  const end = finisherStart(workout.exercises)
  return (
    <ol className="lifts">
      {workout.exercises.map((target, i) => {
        const e = exercise(target.id)!
        const done = setsOn(log, e.id, workout.date).length
        const starts = i > 0 && i === end
        return (
          <li key={e.id} className={starts ? 'finisher' : undefined}>
            {starts && <p>Finish with {finish(workout.exercises)}</p>}
            <a href={`#/${workout.date}/${e.id}`}>
              <span className="order">{i + 1}</span>
              <img src={`./posters/${e.id}.webp`} alt="" width="76" height="76" loading="lazy" />
              <span className="text">
                <b>{e.name}</b>
                {done ? (
                  <span className="done">{target.unit === 'min' ? 'Done' : `${done} of ${target.sets} sets done`}</span>
                ) : (
                  <span>{e.muscles.slice(0, 2).map((m) => m.name).join(', ')}</span>
                )}
              </span>
              <span className="amount">{amount(target)}</span>
            </a>
          </li>
        )
      })}
    </ol>
  )
}
