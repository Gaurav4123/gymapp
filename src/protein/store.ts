import { createStore } from '../store'
import { parse } from './protein'

export const proteinStore = createStore('gymapp:protein:v1', parse)
