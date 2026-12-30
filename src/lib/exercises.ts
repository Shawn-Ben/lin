import { EXERCISES, type Exercise } from '../engine/exercises.ts'
import { TIMED } from '../engine/training.ts'
import { getState, type Data, type OwnExercise } from './store.ts'

// Lin's exercises together with the ones you made yourself
export const MOST_OWN = 50
export const LONGEST_EXERCISE = 40

export const ownExercise = (id: string): OwnExercise | undefined => getState().data.own.find((e) => e.id === id)
export const exerciseOf = (id: string): Exercise | undefined => EXERCISES.find((e) => e.id === id) ?? ownExercise(id)
export const isTimed = (id: string) => TIMED.includes(id) || (ownExercise(id)?.timed ?? false)

// What can be picked. The ones you removed from the list are left out.
export const allExercises = (data: Data): Exercise[] => [...EXERCISES, ...data.own.filter((e) => !e.gone)]
