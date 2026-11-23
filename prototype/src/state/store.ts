import { useSyncExternalStore } from 'react'
import type { Attachment, CalendarEvent, ConflictCurrent, DietaryRestriction, Entity, Meal, Member, MealSuggestion, MemberProfile, Recipe, Routine, Swap, ShoppingItem, Taste, Task } from '../core/model'
import { shiftDates, daysBetween, mondayOf } from '../core/weeks'
import { TODAY } from './dates'
import { createOp, deleteOp, markPurchasedOp, updateOp } from '../core/operations'
import { getAllEntities } from '../core/fixtures'
import { HOGAR_ANA_ID, MEMBER_IDS } from '../core/ids'
import { setDatabaseName } from '../core/storage/db'
import { localDbName, readActiveHousehold } from './household'
import { createHouseholdApi } from './householdApi'
import * as repo from '../core/storage/repo'
import { openDb } from '../core/storage/db'
import * as engine from '../core/sync/engine'
import type { SyncStatus } from '../core/sync/types'
import { clearServer, fakeAdapter, forceConflictFor, setEntity } from '../core/sync/fakeAdapter'
import type { SyncAdapter } from '../core/sync/adapter'
import { createHttpAdapter } from '../core/sync/httpAdapter'
import { uploadPendingPhotos } from '../core/sync/uploads'
import { isCopyExpired, pullNow } from '../core/sync/pull'
import { getLastVerifiedAt } from '../core/storage/pullStore'
import { compressImage } from './image'
import { readSession } from './auth'
import { mergeShoppingList, planShopping } from '../core/shopping'
import { withRevision } from '../core/recipeRevisions'
import { canSeeEvent, type AudienceMember, type HouseholdRole } from '../core/audience'
import { acceptOutcome, newSuggestion, respond } from '../core/suggestions'
import { canConfirmSwap, occurrences, splitRoutine, type Occurrence, type Routine as RoutineRule, type RoutineException } from '../core/routines'
import { buildRoutine, isFirstTurn, withException, type RepeatDraft } from '../core/repeat'

const DEVICE_KEY = 'organizador-device-id'

/** Cuenta de este dispositivo: la de prueba si se fija por entorno; si no, la de la sesión; si no, la ficticia de Ana. */
export const ME = import.meta.env.VITE_TEST_ACCOUNT ?? readSession()?.accountId ?? MEMBER_IDS['member-ana']

/** Con VITE_SYNC_URL se usa el servidor real; sin ella, el simulado en memoria (pruebas y demo). */
const SYNC_URL = import.meta.env.VITE_SYNC_URL
export const REMOTE = !!SYNC_URL

/** Hogar en uso. Con servidor real y sesión, el elegido en este dispositivo (CON-07); si no, el de la demo. */
const ACTIVE = REMOTE ? readActiveHousehold() : null
const SCOPE = ACTIVE?.id ?? HOGAR_ANA_ID
export const HOUSEHOLD = { id: SCOPE, name: ACTIVE?.name ?? 'Hogar Ana', role: ACTIVE?.role ?? 'admin', real: !!ACTIVE }
if (ACTIVE) setDatabaseName(localDbName(ME, SCOPE))
/** Con servidor real solo se sincroniza con la cuenta de prueba o con sesión y hogar elegido. */
const CAN_SYNC = !REMOTE || !!import.meta.env.VITE_TEST_ACCOUNT || (!!readSession() && !!ACTIVE)
const householdApi = ACTIVE && SYNC_URL ? createHouseholdApi({ baseUrl: SYNC_URL }) : null
const http = SYNC_URL
  ? createHttpAdapter({ baseUrl: SYNC_URL, testAccount: import.meta.env.VITE_TEST_ACCOUNT })
  : null
const adapter: SyncAdapter = http ?? fakeAdapter
const photoStore = { listPending: repo.pendingPhotos, getBlob: repo.getPhoto, setStatus: repo.setPhotoStatus }

/** En modo real, solo los miembros son locales; el resto llega del servidor. Con un hogar real, ni eso: los miembros vienen de CON-07. */
const DEMO_MONDAY = '2026-11-09'
const seedEntities = () => {
  if (ACTIVE) return []
  const all = REMOTE ? getAllEntities().filter((e) => e.type === 'member') : getAllEntities()
  return shiftDates(all, daysBetween(DEMO_MONDAY, mondayOf(TODAY)))
}

export interface AppState {
  ready: boolean
  members: Member[]
  tasks: Task[]
  events: CalendarEvent[]
  recipes: Recipe[]
  meals: Meal[]
  shopping: ShoppingItem[]
  attachments: Attachment[]
  profiles: MemberProfile[]
  suggestions: MealSuggestion[]
  routines: Routine[]
  swaps: Swap[]
  photoUrls: Record<string, string>
  sync: SyncStatus
  /** El servidor ha retirado el acceso a este hogar (P-08): la copia local ya se ha borrado. */
  accessRevoked: boolean
  /** Más de 30 días sin verificar con el servidor (Q-16): el contenido se oculta. */
  copyExpired: boolean
  error: string | null
}

let state: AppState = {
  ready: false, members: [], tasks: [], events: [], recipes: [], meals: [], shopping: [], attachments: [], profiles: [], suggestions: [], routines: [], swaps: [], photoUrls: {},
  sync: engine.status(), accessRevoked: false, copyExpired: false, error: null,
}
const listeners = new Set<() => void>()
const emit = (patch: Partial<AppState>) => { state = { ...state, ...patch }; listeners.forEach((l) => l()) }

export function useStore(): AppState {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => state)
}

function deviceId(): string {
  try {
    const id = localStorage.getItem(DEVICE_KEY) ?? crypto.randomUUID()
    localStorage.setItem(DEVICE_KEY, id)
    return id
  } catch {
    return 'dispositivo-sin-almacenamiento'
  }
}

const dataOf = <T,>(list: Entity[]) => list.map((e) => e.data as T)

async function reload(): Promise<void> {
  const [members, tasks, events, recipes, meals, shopping, attachments, profiles, suggestions, routines, swaps, pending] = await Promise.all([
    repo.list('member'), repo.list('task'), repo.list('calendarEvent'), repo.list('recipe'),
    repo.list('meal'), repo.list('shoppingItem'), repo.list('attachment'), repo.list('memberProfile'), repo.list('mealSuggestion'), repo.list('routine'), repo.list('swap'), repo.pendingOps(),
  ])
  const atts = dataOf<Attachment>(attachments)
  const photoUrls = { ...state.photoUrls }
  for (const a of atts) {
    if (photoUrls[a.id]) continue
    const blob = await repo.getPhoto(a.id)
    if (blob) photoUrls[a.id] = URL.createObjectURL(blob)
  }
  emit({
    members: dataOf(members), tasks: dataOf(tasks), events: dataOf(events), recipes: dataOf(recipes),
    meals: dataOf(meals), shopping: dataOf(shopping), attachments: atts, profiles: dataOf(profiles), suggestions: dataOf(suggestions), routines: dataOf(routines), swaps: dataOf(swaps), photoUrls,
    sync: { ...engine.status(), online: navigator.onLine, pending: pending.length },
  })
}

/** Arranque: datos ficticios si la base está vacía y servidor simulado con el mismo estado. */
export async function initStore(): Promise<void> {
  try {
    await repo.seedIfEmpty(seedEntities())
    if (REMOTE) emit({ copyExpired: isCopyExpired(await getLastVerifiedAt(), new Date()) })
    for (const type of ['member', 'task', 'calendarEvent', 'recipe', 'meal', 'shoppingItem', 'memberProfile', 'mealSuggestion', 'routine', 'swap'] as const) {
      for (const e of await repo.list(type)) setEntity(e)
    }
    engine.subscribe((sync) => emit({ sync: { ...sync, online: navigator.onLine } }))
    const onNet = () => { emit({ sync: { ...state.sync, online: navigator.onLine } }); if (navigator.onLine && CAN_SYNC) void syncNow() }
    window.addEventListener('online', onNet)
    window.addEventListener('offline', onNet)
    await reload()
    emit({ ready: true })
    if (REMOTE && CAN_SYNC) {
      void autoSync()
      // Los cambios de las demás personas llegan mientras la app está a la vista y al volver a ella.
      window.setInterval(() => void autoSync(), PULL_EVERY)
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void autoSync() })
    }
  } catch (e) {
    emit({ ready: true, error: e instanceof Error ? e.message : 'No se pudieron abrir los datos locales.' })
  }
}

async function run(fn: () => Promise<void>): Promise<void> {
  try {
    await fn()
    emit({ error: null })
  } catch (e) {
    emit({ error: e instanceof Error ? e.message : 'No se pudo guardar el cambio.' })
  }
  await reload()
  scheduleSync()
}

/* ---------- Sincronización automática (solo con servidor) ---------- */
const SYNC_DELAY = 1200
const PULL_EVERY = 10_000
let syncTimer = 0
let syncing = false
const canAuto = () => REMOTE && CAN_SYNC && navigator.onLine && document.visibilityState === 'visible' && !state.accessRevoked

/** Tras un cambio, se envía solo; varios cambios seguidos van juntos. */
function scheduleSync(): void {
  if (!canAuto() || syncing || state.sync.pending === 0) return
  window.clearTimeout(syncTimer)
  syncTimer = window.setTimeout(() => void autoSync(), SYNC_DELAY)
}
async function autoSync(): Promise<void> {
  if (!canAuto() || syncing) return
  syncing = true
  try { await syncNow() } finally { syncing = false }
  // Lo que se cambió mientras tanto.
  scheduleSync()
}

/* Versión optimista: cada cambio local sube la versión y la operación lleva la anterior como baseVersion. */
function saveUpdate<T extends { id: string; version: number }>(type: Entity['type'], before: T, patch: Partial<T>) {
  const next = { ...before, ...patch, version: before.version + 1 }
  return repo.save({ type, data: next } as unknown as Entity, updateOp(SCOPE, before.id, type, before.version, next))
}
function saveCreate<T extends { id: string }>(type: Entity['type'], data: T) {
  return repo.save({ type, data } as unknown as Entity, createOp(SCOPE, data.id, type, data))
}
function saveDelete(type: Entity['type'], item: { id: string; version: number }) {
  return repo.remove(item.id, deleteOp(SCOPE, item.id, type, item.version))
}

/* ---------- Tareas ---------- */
export const toggleTask = (t: Task) => run(() => saveUpdate('task', t, { done: !t.done }))
export const updateTask = (t: Task, patch: Partial<Task>) => run(() => saveUpdate('task', t, patch))
export const deleteTask = (t: Task) => run(() => saveDelete('task', t))
export const addTask = (input: Omit<Task, 'id' | 'version' | 'done'>) =>
  run(() => saveCreate('task', { ...input, id: crypto.randomUUID(), done: false, version: 1 }))

/* ---------- Perfil de comensal (Q-09) ---------- */
export const profileOf = (s: AppState, accountId: string) => s.profiles.find((p) => p.accountId === accountId)

/** Crea el perfil si la persona aún no tiene uno; si lo tiene, aplica el cambio. */
export const saveProfile = (accountId: string, patch: { restrictions?: DietaryRestriction[]; tastes?: Taste[]; consentAt?: string | null }) =>
  run(async () => {
    const existing = profileOf(state, accountId)
    if (existing) return saveUpdate('memberProfile', existing, patch)
    await saveCreate('memberProfile', {
      id: crypto.randomUUID(), accountId, restrictions: [], tastes: [], consentAt: null, version: 1, ...patch,
    })
  })

/* ---------- Agenda (REQ-11) ---------- */
const ROLE: Record<Member['role'], HouseholdRole> = { admin: 'admin', adulto: 'adult', menor: 'minor' }
export const audienceMembers = (s: AppState): AudienceMember[] => s.members.map((m) => ({ id: m.id, name: m.name, role: ROLE[m.role] }))

/** Eventos que esta cuenta puede ver: el mismo filtro que aplica el servidor, también en la copia local. */
export function visibleEvents(s: AppState): CalendarEvent[] {
  const me = s.members.find((m) => m.id === ME)
  const viewer = { accountId: ME, role: me ? ROLE[me.role] : 'minor' as const }
  return s.events.filter((e) => canSeeEvent(viewer, e.ownerId, e.audience))
}
export const addEvent = (input: Omit<CalendarEvent, 'id' | 'version' | 'ownerId'>) =>
  run(() => saveCreate('calendarEvent', { ...input, ownerId: ME, id: crypto.randomUUID(), version: 1 }))
export const updateEvent = (e: CalendarEvent, patch: Partial<CalendarEvent>) => run(() => saveUpdate('calendarEvent', e, patch))
export const deleteEvent = (e: CalendarEvent) => run(() => saveDelete('calendarEvent', e))

/* ---------- Sugerencias de menú (REQ-09) ---------- */
/** Rol de esta cuenta en el hogar. */
export function myRole(s: AppState): HouseholdRole {
  const me = s.members.find((m) => m.id === ME)
  return me ? ROLE[me.role] : 'minor'
}
export const suggestMeal = (meal: Meal, title: string, recipeId: string | null) =>
  run(() => saveCreate('mealSuggestion', newSuggestion(meal, ME, title, recipeId, crypto.randomUUID())))

/** Acepta y aplica a la comida en una sola transacción. Devuelve el motivo si hay que revisar antes (AC-09). */
export async function acceptSuggestion(sug: MealSuggestion): Promise<string | null> {
  const meal = state.meals.find((m) => m.id === sug.mealId)
  if (!meal) return 'Esa comida ya no está en el menú.'
  const outcome = acceptOutcome(meal, sug)
  if (outcome.kind === 'needs_review') return outcome.reason
  await run(async () => {
    const nextMeal: Meal = { ...meal, ...outcome.mealPatch, version: meal.version + 1 }
    const nextSug: MealSuggestion = { ...sug, ...outcome.suggestionPatch, version: sug.version + 1 }
    await repo.saveBatch([
      { entity: { type: 'meal', data: nextMeal }, op: updateOp(SCOPE, meal.id, 'meal', meal.version, nextMeal) },
      { entity: { type: 'mealSuggestion', data: nextSug }, op: updateOp(SCOPE, sug.id, 'mealSuggestion', sug.version, nextSug) },
    ])
  })
  return null
}
export const respondSuggestion = (sug: MealSuggestion, action: 'dismiss' | 'more' | 'reply', text?: string) =>
  run(() => saveUpdate('mealSuggestion', sug, respond(sug, action, text)))
export const withdrawSuggestion = (sug: MealSuggestion) => run(() => saveDelete('mealSuggestion', sug))

/* ---------- Rutinas y relevos (REQ-10) ---------- */
export interface RoutineTurn { routine: Routine; occurrence: Occurrence }

/** Turnos de las rutinas en un rango, con los relevos confirmados ya aplicados. */
export function routineTurns(s: AppState, from: string, to: string): RoutineTurn[] {
  return s.routines
    .flatMap((routine) => occurrences(routine.id, routine, from, to, s.swaps).map((occurrence) => ({ routine, occurrence })))
    .sort((a, b) => a.occurrence.date.localeCompare(b.occurrence.date) || (a.occurrence.time ?? '99').localeCompare(b.occurrence.time ?? '99') || a.routine.title.localeCompare(b.routine.title))
}

/** Tarea que da por hecho un turno. */
const doneTask = (s: AppState, t: RoutineTurn) => s.tasks.find((x) => x.done && x.routineRef?.routineId === t.routine.id && x.routineRef.date === t.occurrence.date)
export const turnDone = (s: AppState, t: RoutineTurn): boolean => !!doneTask(s, t)
/** Marca o desmarca un turno. El hecho queda como tarea terminada: se ve en «Hechas» y cuenta en el reparto. */
export const markTurn = (s: AppState, t: RoutineTurn) => run(async () => {
  const done = doneTask(s, t)
  // Un menor no borra tareas: si se equivoca, la reabre un adulto.
  if (done) return saveDelete('task', done)
  const o = t.occurrence
  await saveCreate('task', {
    id: crypto.randomUUID(), title: o.title, date: o.date, ...(o.time ? { time: o.time } : {}), durationMin: o.durationMin,
    assigneeId: o.assignee ?? ME, done: true, routineRef: { routineId: t.routine.id, date: o.date }, version: 1,
  })
})

export const addRoutine = (rule: RoutineRule) => run(() => saveCreate('routine', { ...rule, id: crypto.randomUUID(), version: 1 }))
export const editTurn = (r: Routine, ex: RoutineException) => run(() => saveUpdate('routine', r, { exceptions: withException(r, ex).exceptions }))
export const skipTurn = (r: Routine, date: string) => editTurn(r, { date, skip: true })
export const endRoutine = (r: Routine, date: string) => run(() => (isFirstTurn(r, date) ? saveDelete('routine', r) : replaceRoutine(r, splitRoutine(r, date).before)))

/** Cambia una rutina desde un turno. Si es el primero, es la rutina entera; si no, la anterior acaba y empieza otra. */
export const saveRoutineFrom = (r: Routine, date: string, draft: RepeatDraft, base: { title: string; durationMin: number }) => run(async () => {
  const { before, after } = splitRoutine(r, date)
  const next = buildRoutine(draft, { ...base, startDate: date }, { window: r.window, exceptions: after.exceptions })
  if (isFirstTurn(r, date)) return replaceRoutine(r, next)
  await replaceRoutine(r, before)
  await saveCreate('routine', { ...next, id: crypto.randomUUID(), version: 1 })
})
/** Sustituye la regla entera: los campos que ya no están desaparecen. */
const replaceRoutine = (r: Routine, rule: RoutineRule) => {
  const { id, version } = r
  const next = { ...rule, id, version: version + 1 }
  return repo.save({ type: 'routine', data: next } as unknown as Entity, updateOp(SCOPE, id, 'routine', version, next))
}

function turnOwner(s: AppState, routineId: string, date: string, excludeSwapId?: string): string | null {
  const routine = s.routines.find((r) => r.id === routineId)
  if (!routine) return null
  const swaps = s.swaps.filter((w) => w.id !== excludeSwapId)
  return occurrences(routine.id, routine, date, date, swaps)[0]?.assignee ?? null
}

/** Ceder un turno propio (sin deuda) o intercambiarlo por otro de quien lo cubre. */
export const proposeSwap = (routine: Routine, date: string, to: string, compensationDate: string | null) => run(async () => {
  if (turnOwner(state, routine.id, date) !== ME) throw new Error('Solo puedes ceder un turno tuyo.')
  if (compensationDate && turnOwner(state, routine.id, compensationDate) !== to) throw new Error('El turno que ofreces a cambio no es de esa persona.')
  await saveCreate('swap', {
    id: crypto.randomUUID(), version: 1, occurrence: { routineId: routine.id, date }, from: ME, to,
    acceptedByFrom: true, acceptedByTo: false, compensation: compensationDate ? { routineId: routine.id, date: compensationDate } : null,
    status: 'proposed' as const, basedOnVersion: routine.version,
  })
})

/** Quien cubre acepta: se confirma solo si el turno sigue siendo de quien lo cede (CON-03). Devuelve el motivo si no. */
export async function acceptSwap(swap: Swap): Promise<string | null> {
  const routine = state.routines.find((r) => r.id === swap.occurrence.routineId)
  if (!routine) return 'Esa rutina ya no existe.'
  const next = { ...swap, acceptedByTo: true, status: 'confirmed' as const }
  const check = canConfirmSwap(next, turnOwner(state, routine.id, swap.occurrence.date, swap.id), routine.version)
  if (!check.ok) return check.reason
  await run(() => saveUpdate('swap', swap, { acceptedByTo: true, status: 'confirmed' }))
  return null
}
export const rejectSwap = (swap: Swap) => run(() => saveUpdate('swap', swap, { status: 'rejected' }))
export const cancelSwap = (swap: Swap) => run(() => saveUpdate('swap', swap, { status: 'cancelled' }))

/* ---------- Compra ---------- */
export const togglePurchased = (i: ShoppingItem) => run(async () => {
  if (i.purchased) return saveUpdate('shoppingItem', i, { purchased: false })
  const next = { ...i, purchased: true, version: i.version + 1 }
  await repo.save({ type: 'shoppingItem', data: next }, markPurchasedOp(SCOPE, i.id, i.version))
})
export const addShoppingItem = (input: { name: string; qty: number; unit: string }) =>
  run(() => saveCreate('shoppingItem', { ...input, id: crypto.randomUUID(), purchased: false, source: 'manual' as const, version: 1 }))
export const deleteShoppingItem = (i: ShoppingItem) => run(() => saveDelete('shoppingItem', i))
/** Varios artículos a la vez: la lista se repinta una sola vez, sin órdenes intermedios. */
export const updateShoppingItems = (changes: { item: ShoppingItem; patch: Partial<ShoppingItem> }[]) =>
  run(() => repo.saveBatch(changes.map(({ item, patch }) => {
    const next = { ...item, ...patch, version: item.version + 1 }
    return { entity: { type: 'shoppingItem', data: next } as unknown as Entity, op: updateOp(SCOPE, item.id, 'shoppingItem', item.version, next) }
  })))
export const updateShoppingItem = (i: ShoppingItem, patch: Partial<ShoppingItem>) => run(() => saveUpdate('shoppingItem', i, patch))

/** Cambios previstos en la compra a partir del menú (se muestran antes de aplicarlos). */
export const shoppingPlanOf = (s: AppState) => mergeShoppingList(s.shopping, planShopping(s.meals, s.recipes))

/** Aplica la compra prevista: cada cambio con su operación; los artículos manuales no se tocan. */
export const applyShoppingPlan = () => run(async () => {
  const plan = shoppingPlanOf(state)
  const capitalize = (t: string) => t.charAt(0).toLocaleUpperCase('es-ES') + t.slice(1)
  const changes: repo.BatchChange[] = [
    ...plan.create.map((item) => {
      const data: ShoppingItem = { ...item, name: capitalize(item.name), id: crypto.randomUUID(), version: 1 }
      return { entity: { type: 'shoppingItem' as const, data }, op: createOp(SCOPE, data.id, 'shoppingItem', data) }
    }),
    ...plan.update.map(({ item, patch }) => {
      const data: ShoppingItem = { ...item, ...patch, version: item.version + 1 }
      return { entity: { type: 'shoppingItem' as const, data }, op: updateOp(SCOPE, item.id, 'shoppingItem', item.version, data) }
    }),
    ...plan.remove.map((item) => ({ deleteId: item.id, op: deleteOp(SCOPE, item.id, 'shoppingItem', item.version) })),
  ]
  // Todo el plan en una transacción: si la app se cierra a mitad, no queda una compra a medias.
  await repo.saveBatch(changes)
})

/* ---------- Menú y recetas ---------- */
export const updateMeal = (m: Meal, patch: Partial<Meal>) => run(() => saveUpdate('meal', m, patch))
export const addMeal = (input: Omit<Meal, 'id' | 'version'>) =>
  run(() => saveCreate('meal', { ...input, id: crypto.randomUUID(), version: 1 }))
export const deleteMeal = (m: Meal) => run(() => saveDelete('meal', m))
export const updateRecipe = (r: Recipe, patch: Partial<Recipe>) =>
  run(() => { const { revisions } = withRevision(r, { ...r, ...patch }, TODAY); return saveUpdate('recipe', r, revisions ? { ...patch, revisions } : patch) })
export const addRecipe = (input: Omit<Recipe, 'id' | 'version' | 'photoIds'>) => {
  const id = crypto.randomUUID()
  return run(() => saveCreate('recipe', { ...input, id, photoIds: [], version: 1 })).then(() => id)
}

/** Comprime la imagen y la guarda junto con su adjunto y su operación. */
export const addRecipePhoto = (recipe: Recipe, file: File) => run(async () => {
  const blob = await compressImage(file).catch(() => { throw new Error('No se pudo leer la foto. Prueba con otra imagen.') })
  const id = crypto.randomUUID()
  const attachment: Attachment = { id, recipeId: recipe.id, mime: blob.type, size: blob.size, status: 'local' }
  await repo.addPhoto(recipe.id, blob, id, REMOTE ? null : createOp(SCOPE, id, 'attachment', attachment, []))
})

export const photosOf = (s: AppState, recipeId: string) => s.attachments.filter((a) => a.recipeId === recipeId)

/* ---------- Sincronización y diagnóstico ---------- */
let inFlight: Promise<void> | null = null
/** Una sola sincronización a la vez: la manual se une a la automática si ya está en marcha. */
export const syncNow = (): Promise<void> => (inFlight ??= doSync().finally(() => { inFlight = null }))
const doSync = () => run(async () => {
  await engine.syncNow(adapter, deviceId(), 8000)
  const result = await pullNow(adapter, deviceId(), SCOPE)
  if (result === 'revoked') emit({ accessRevoked: true, copyExpired: false })
  if (result === 'ok') emit({ accessRevoked: false, copyExpired: false })
  // Las fotos van después del push: su receta tiene que existir ya en el servidor.
  if (http && result === 'ok') await uploadPendingPhotos(http, photoStore, SCOPE)
  if (ACTIVE && result === 'ok') await refreshMembers()
})

const ROLE_TO_LOCAL = { admin: 'admin', adult: 'adulto', minor: 'menor' } as const
/** Miembros del hogar real (CON-07), guardados en local para verlos sin red. */
async function refreshMembers(): Promise<void> {
  if (!householdApi) return
  const r = await householdApi.members(SCOPE)
  if (!r.ok) return
  const members: Member[] = r.data.map((m) => ({ id: m.accountId, name: m.name, initial: (m.name.trim()[0] ?? '?').toUpperCase(), role: ROLE_TO_LOCAL[m.role] }))
  await repo.replaceType('member', members.map((data) => ({ type: 'member' as const, data })))
  await reload()
}
export const simulateConflictOnNextSync = (entityId: string) => forceConflictFor(entityId)

/** Resuelve un conflicto: «mine» reenvía mi versión sobre la del servidor; «theirs» adopta la del servidor. */
export const resolveConflict = (operationId: string, choice: 'mine' | 'theirs') => run(async () => {
  const c = state.sync.conflicts.find((x) => x.operation.operationId === operationId)
  if (!c) return
  const current = c.current as ConflictCurrent | undefined
  if (current && choice === 'theirs') {
    const entity = { type: c.operation.entityType, data: { ...current.data, version: current.version } } as Entity
    const db = await openDb()
    await db.put('entities', entity)
  } else if (current && choice === 'mine') {
    const mine = await repo.get(c.operation.entityId)
    const base = current.version
    if (mine) {
      const next = { ...(mine.data as object), version: base + 1 }
      await repo.save({ ...mine, data: next } as Entity, updateOp(SCOPE, mine.data.id, mine.type, base, next))
    }
  }
  const db = await openDb()
  await db.delete('meta', `conflict:${operationId}`)
  emit({ sync: { ...state.sync, conflicts: state.sync.conflicts.filter((x) => x.operation.operationId !== operationId) } })
})

export const resetLocalData = () => run(async () => {
  Object.values(state.photoUrls).forEach((u) => URL.revokeObjectURL(u))
  emit({ photoUrls: {} })
  await repo.resetAll()
  clearServer()
  await repo.seedIfEmpty(seedEntities())
  // El servidor simulado recibe lo mismo que la base local (ya llevado a la semana actual).
  for (const type of ['member', 'task', 'calendarEvent', 'recipe', 'meal', 'shoppingItem', 'memberProfile', 'mealSuggestion', 'routine', 'swap'] as const) {
    for (const e of await repo.list(type)) setEntity(e)
  }
})
