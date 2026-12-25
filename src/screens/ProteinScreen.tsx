import { type FormEvent, useState } from 'react'
import { Back } from '../components/Back'
import { Foods } from '../components/Foods'
import { TabBar } from '../components/TabBar'
import { add, dateOf, dayKey, type Entry, type Food, foods, goalFor, GRAMS_PER_KG, keepFood, lastDays, type Log, onDay, remove, sameFood, total } from '../protein/protein'
import { proteinStore } from '../protein/store'

/** Bigger portions look like heavier plates. */
const plate = (grams: number) => (grams >= 30 ? 'red' : grams >= 20 ? 'blue' : grams >= 12 ? 'yellow' : 'green')
const number = (text: string) => Number(text.replace(',', '.'))

export function ProteinScreen() {
  const log = proteinStore.useValue()
  const failed = proteinStore.useFailed()
  const save = proteinStore.set
  const [picked, setPicked] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [changing, setChanging] = useState(false)
  const [removed, setRemoved] = useState<Entry | null>(null)
  const today = dayKey()
  const week = lastDays(today)
  const day = picked && week.includes(picked) ? picked : today

  if (!log.goal || editing) {
    return (
      <div className="protein tabbed">
        <Goal log={log} onCancel={log.goal ? () => setEditing(false) : undefined} onSave={(goal, weight) => {
          save({ ...log, goal, weight })
          setEditing(false)
          scrollTo(0, 0)
        }} />
        <TabBar at="protein" />
      </div>
    )
  }

  const goal = log.goal
  const eaten = total(log, day)
  const left = goal - eaten
  const entries = onDay(log, day)
  const eat = (food: Food, keep = false) => {
    setRemoved(null)
    save(add(keep ? keepFood(log, food) : log, { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, day, name: food.name, grams: food.grams }))
  }
  const top = Math.max(goal, ...week.map((d) => total(log, d)))
  // Your own amount wins over the built-in one.
  const shown = [...log.foods, ...foods.filter((f) => !log.foods.some((m) => sameFood(m.name, f.name)))]

  return (
    <div className="protein tabbed">
      <div className="loaded">
        <header>
          <h1>Protein</h1>
          <span>Goal {goal} g</span>
        </header>
        <p className="count" aria-live="polite">
          <b>{eaten}</b> g
          <span>{left > 0 ? `${left} g to go` : 'Goal reached'}{day !== today && `, ${dateOf(day).toLocaleDateString('en', { weekday: 'long' })}`}</span>
        </p>
        <div className="barbell" aria-hidden="true">
          <i className="collar" />
          <div className="sleeve">
            {entries.map((e) => (
              <i key={e.id} className="weight" data-plate={plate(e.grams)} style={{ inlineSize: `${(100 * e.grams) / Math.max(goal, eaten)}%` }} />
            ))}
          </div>
        </div>
      </div>

      {failed && <p className="warning" role="alert">This could not be saved on your phone. Turn off Private Browsing, or free up some space.</p>}

      <section>
        <div className="top">
          <h2>{changing ? 'Your foods' : 'Tap what you ate'}</h2>
          {!changing && log.foods.length > 0 && <button className="link" onClick={() => setChanging(true)}>Change your foods</button>}
        </div>
        {changing ? <Foods log={log} onSave={save} onDone={() => setChanging(false)} /> : <>
        <div className="foods">
          {shown.map((f) => (
            <button key={f.name} onClick={() => eat(f)} aria-label={`Add ${f.name}, ${f.grams} grams of protein`}>
              <span><b>{f.name}</b><small>{f.portion ?? 'Added by you'}</small></span>
              <em>{f.grams} g</em>
            </button>
          ))}
        </div>
        <Custom onAdd={eat} />
        </>}
      </section>

      <section>
        <h2>{day === today ? 'Eaten today' : `Eaten on ${dateOf(day).toLocaleDateString('en', { weekday: 'long' })}`}</h2>
        {entries.length === 0 && <p>Nothing yet. Tap a food above to add it.</p>}
        <ul className="entries">
          {[...entries].reverse().map((e) => (
            <li key={e.id}>
              <span>{e.name || 'Protein'}</span>
              <b>{e.grams} g</b>
              <button aria-label={`Remove ${e.name || 'protein'}, ${e.grams} grams`} onClick={() => {
                setRemoved(e)
                save(remove(log, e.id))
              }}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            </li>
          ))}
        </ul>
        {removed && (
          <p className="undo" role="status">
            Removed {removed.name || 'protein'}
            <button onClick={() => {
              save(add(log, removed))
              setRemoved(null)
            }}>Undo</button>
          </p>
        )}
      </section>

      <section>
        <h2>Last 7 days</h2>
        <p>Tap a day to see it or add something you forgot.</p>
        <div className="days">
          <i className="line" style={{ insetBlockEnd: `calc(1.75rem + ${(7 * goal) / top}rem)` }} />
          {week.map((d) => {
            const grams = total(log, d)
            return (
              <button key={d} aria-pressed={d === day} data-met={grams >= goal} onClick={() => {
                setPicked(d)
                setRemoved(null)
                scrollTo({ top: 0 })
              }} aria-label={`${dateOf(d).toLocaleDateString('en', { weekday: 'long' })}, ${grams} of ${goal} grams`}>
                <i style={{ blockSize: `${(7 * grams) / top}rem` }} />
                <b>{dateOf(d).toLocaleDateString('en', { weekday: 'short' })}</b>
              </button>
            )
          })}
        </div>
      </section>
      <div className="more"><button className="link" onClick={() => {
        setEditing(true)
        scrollTo(0, 0)
      }}>Change goal</button></div>
      <TabBar at="protein" />
    </div>
  )
}

function Custom({ onAdd }: { onAdd: (food: Food, keep: boolean) => void }) {
  const [name, setName] = useState('')
  const [grams, setGrams] = useState('')
  const [keep, setKeep] = useState(true)
  const value = number(grams)
  const valid = value > 0 && value <= 300
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!valid) return
    onAdd({ name: name.trim(), grams: Math.round(value) || 1 }, keep && name.trim() !== '')
    setName('')
    setGrams('')
    setKeep(true)
  }
  return (
    <form className="custom" onSubmit={submit}>
      <label>Something else<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Protein bar" maxLength={40} autoComplete="off" /></label>
      <label>Protein (g)<input value={grams} onChange={(e) => setGrams(e.target.value)} placeholder="20" inputMode="decimal" maxLength={5} autoComplete="off" /></label>
      <button disabled={!valid}>Add</button>
      <label className="keep"><input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} />Keep in your foods</label>
    </form>
  )
}

function Goal({ log, onSave, onCancel }: { log: Log; onSave: (goal: number, weight: number | null) => void; onCancel?: () => void }) {
  const [weight, setWeight] = useState(log.weight ? String(log.weight) : '')
  const [goal, setGoal] = useState(log.goal ? String(log.goal) : '')
  const kg = number(weight)
  const sane = kg >= 35 && kg <= 250
  const value = Math.round(number(goal))
  const valid = value >= 30 && value <= 400
  return (
    <form className="goal" onSubmit={(event) => {
      event.preventDefault()
      if (valid) onSave(value, sane ? kg : null)
    }}>
      {onCancel && <Back onClick={onCancel} />}
      <h1>{log.goal ? 'Change your goal' : 'Set your protein goal'}</h1>
      <p>To lose fat and keep muscle, eat about {GRAMS_PER_KG} g of protein a day for each kg you weigh. If you have a lot of weight to lose, enter your target weight instead.</p>
      <label>Your weight (kg)
        <input value={weight} inputMode="decimal" maxLength={5} autoComplete="off" placeholder="70" onChange={(e) => {
          setWeight(e.target.value)
          const next = number(e.target.value)
          if (next >= 35 && next <= 250) setGoal(String(goalFor(next)))
        }} />
      </label>
      {sane && <p className="formula" aria-live="polite">{kg} kg × {GRAMS_PER_KG} g = <b>{goalFor(kg)} g a day</b></p>}
      <label>Daily goal (g of protein)
        <input value={goal} inputMode="numeric" maxLength={3} autoComplete="off" placeholder="140" onChange={(e) => setGoal(e.target.value)} />
      </label>
      <button className="go" disabled={!valid}>Save goal</button>
      <p className="note">If you have kidney disease, ask your doctor before eating more protein.</p>
    </form>
  )
}
