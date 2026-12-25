import { type FormEvent, useState } from 'react'
import { changeFood, dropFood, type Food, type Log } from '../protein/protein'

const number = (text: string) => Number(text.replace(',', '.'))
const sane = (grams: number) => grams > 0 && grams <= 300

/** Change and remove the foods that somebody added. */
export function Foods({ log, onSave, onDone }: { log: Log; onSave: (log: Log) => void; onDone: () => void }) {
  const [before, setBefore] = useState<{ foods: Food[]; name: string } | null>(null)
  return (
    <div className="mine">
      {log.foods.length === 0 && <p>You have no foods of your own.</p>}
      {log.foods.map((food) => (
        <EditFood key={`${food.name}/${food.grams}/${food.portion}`} food={food}
          onSave={(next) => {
            setBefore(null)
            onSave(changeFood(log, food.name, next))
          }}
          onRemove={() => {
            setBefore({ foods: log.foods, name: food.name })
            onSave(dropFood(log, food.name))
          }} />
      ))}
      {before && (
        <p className="undo" role="status">
          Removed {before.name}
          <button onClick={() => {
            onSave({ ...log, foods: before.foods })
            setBefore(null)
          }}>Undo</button>
        </p>
      )}
      <button className="go" onClick={onDone}>Done</button>
    </div>
  )
}

function EditFood({ food, onSave, onRemove }: { food: Food; onSave: (food: Food) => void; onRemove: () => void }) {
  const [name, setName] = useState(food.name)
  const [portion, setPortion] = useState(food.portion ?? '')
  const [grams, setGrams] = useState(String(food.grams))
  const value = number(grams)
  const valid = name.trim() !== '' && sane(value)
  const same = name.trim() === food.name && portion.trim() === (food.portion ?? '') && value === food.grams
  return (
    <form onSubmit={(event: FormEvent) => {
      event.preventDefault()
      if (valid) onSave({ name: name.trim(), grams: Math.round(value) || 1, ...(portion.trim() && { portion: portion.trim() }) })
    }}>
      <label>Name<input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="off" /></label>
      <label>Portion<input value={portion} onChange={(e) => setPortion(e.target.value)} placeholder="1 bowl" maxLength={30} autoComplete="off" /></label>
      <label>Protein (g)<input value={grams} onChange={(e) => setGrams(e.target.value)} inputMode="decimal" maxLength={5} autoComplete="off" /></label>
      <div className="acts">
        <button type="button" aria-label={`Remove ${food.name}`} onClick={onRemove}>Remove</button>
        <button disabled={!valid || same}>Save</button>
      </div>
    </form>
  )
}
