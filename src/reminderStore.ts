import { parse } from './reminder'
import { createStore } from './store'

export const reminderStore = createStore('gymapp:backup:v1', parse)
