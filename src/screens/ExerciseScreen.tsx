import { useState } from 'react'
import { Back } from '../components/Back'
import { Amounts, Guide } from '../components/Guide'
import { SetLog } from '../components/SetLog'
import { Stage, type Shown } from '../components/Stage'
import { exercise } from '../data'
import type { Workout } from '../plan/plan'
import { useAwake } from '../useAwake'

export function ExerciseScreen({ plan, at, back }: { plan: Workout; at: number; back: string }) {
  const target = plan.exercises[at]
  const e = exercise(target.id)!
  const [shown, setShown] = useState<Shown>({ mistake: null, wrong: false })
  const [muscle, setMuscle] = useState(0)
  useAwake()
  const link = (i: number) => `#/${plan.date}/${plan.exercises[i].id}`
  const following = plan.exercises[at + 1]

  return (
    <div className="exercise" data-plate={plan.plate}>
      <div className="pinned">
        <header className="bar">
          <Back to={back} />
          <h1>{e.name}</h1>
          <span aria-label={`Exercise ${at + 1} of ${plan.exercises.length}`}>{at + 1}/{plan.exercises.length}</span>
        </header>
        <Stage exercise={e} shown={shown} onShown={setShown} muscle={muscle} onMuscle={setMuscle} />
      </div>

      <main>
        <Amounts target={target} />

        <SetLog target={target} date={plan.date} />

        <Guide exercise={e} unit={target.unit} shown={shown} onShown={setShown} muscle={muscle} onMuscle={setMuscle} />
        <a className="link" href={`#/${plan.date}/swap/${e.id}`}>Swap for another exercise</a>
        <p className="note">The 3D model is a guide to the movement. Stop if something hurts.</p>
      </main>

      <div className="dock">
        {at > 0 && (
          <a className="back" href={link(at - 1)} aria-label={`Previous: ${exercise(plan.exercises[at - 1].id)!.name}`}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          </a>
        )}
        {following ? (
          <a className="go" href={link(at + 1)}><small>Next</small>{exercise(following.id)!.name}</a>
        ) : (
          <a className="go" href={back}>Finish</a>
        )}
      </div>
    </div>
  )
}
