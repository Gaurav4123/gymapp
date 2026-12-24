import { focusWeek } from './data'
import { createStore } from './store'

/** Turned by hand when the weeks are the wrong way round. After that they keep taking turns. */
const shift = createStore('gymapp:focus:v1', (text) => (text === '1' ? 1 : 0))

export const useTurn = () => focusWeek(new Date(), shift.useValue())
export const swapFocus = () => shift.set(shift.get() ? 0 : 1)
