import { type ReactNode, useState } from 'react'
import type { Exercise } from '../data'
import type { Target } from '../plan/plan'
import { Amounts, Guide } from './Guide'
import { type Shown, Stage } from './Stage'

/** An exercise in 3D, to look at before it goes into the workout. */
export function Preview({ exercise: e, target, plate, back, children }: { exercise: Exercise; target: Target; plate: string; back: ReactNode; children: ReactNode }) {
  const [shown, setShown] = useState<Shown>({ mistake: null, wrong: false })
  const [muscle, setMuscle] = useState(0)
  return (
    <div className="exercise preview" data-plate={plate}>
      <div className="pinned">
        <header className="bar">
          {back}
          <h1>{e.name}</h1>
        </header>
        <Stage exercise={e} shown={shown} onShown={setShown} muscle={muscle} onMuscle={setMuscle} />
      </div>
      <main>
        <Amounts target={target} />
        <Guide exercise={e} unit={target.unit} shown={shown} onShown={setShown} muscle={muscle} onMuscle={setMuscle} />
        <p className="note">The 3D model is a guide to the movement. Stop if something hurts.</p>
      </main>
      <div className="dock">{children}</div>
    </div>
  )
}
