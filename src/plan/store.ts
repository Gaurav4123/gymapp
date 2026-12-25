import { createStore } from '../store'
import { defaultPlan, parsePlan } from './plan'

/** null while nobody has changed the starting plan. */
export const planStore = createStore('gymapp:plan:v1', parsePlan)
export const usePlan = () => planStore.useValue() ?? defaultPlan
