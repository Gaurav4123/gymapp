import { exercise } from './data'

/** An exercise that has left the library still has its id. */
export const nameOf = (id: string) => exercise(id)?.name ?? id.replaceAll('-', ' ').replace(/^./, (c) => c.toUpperCase())
