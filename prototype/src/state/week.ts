import { useSyncExternalStore } from 'react'
import { addDaysIso, mondayOf, weekDates, weekRangeLabel } from '../core/weeks'
import { TODAY } from './dates'

let monday = mondayOf(TODAY)
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export function setWeek(m: string) { monday = mondayOf(m); emit() }
export const prevWeek = () => setWeek(addDaysIso(monday, -7))
export const nextWeek = () => setWeek(addDaysIso(monday, 7))
export const thisWeek = () => setWeek(TODAY)

export interface WeekView { monday: string; dates: string[]; label: string; isCurrent: boolean }
let cache: WeekView | null = null
function snapshot(): WeekView {
  if (!cache || cache.monday !== monday) cache = { monday, dates: weekDates(monday), label: weekRangeLabel(monday), isCurrent: monday === mondayOf(TODAY) }
  return cache
}
export function useWeek(): WeekView {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, snapshot, snapshot)
}
