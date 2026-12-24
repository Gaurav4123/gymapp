import { createStore } from '../store'
import { parse } from './lifts'

export const liftStore = createStore('gymapp:lifts:v1', parse)
