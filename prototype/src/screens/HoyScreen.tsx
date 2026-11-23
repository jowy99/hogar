import { useState } from 'react'
import type { CalendarEvent, Task } from '../core/model'
import { EmptyState, GroupedSection, LargeTitleHeader, ListRow, MealCard, SegmentedControl, Avatar, HeaderButton, areaStyle, WeekNav } from '../ui'
import { addDays, dayLabel, dueLabel, longDate, TODAY } from '../state/dates'
import { useWeek } from '../state/week'
import { audienceMembers, deleteEvent, deleteTask, ME, photosOf, toggleTask, updateTask, useStore, visibleEvents, type AppState } from '../state/store'
import { openRecipe } from '../state/recipeOrigin'
import { describeAudience } from '../core/audience'
import { NewTaskSheet } from './NewTaskSheet'
import { EventSheet } from './EventSheet'
import { Icon } from '../ui'
import './HoyScreen.css'

type View = 'hoy' | 'semana'

/** Pantalla de referencia: el resto de pantallas siguen este mismo patrón. */
export function HoyScreen() {
  const s = useStore()
  const [view, setView] = useState<View>('hoy')
  const [sheet, setSheet] = useState(false)
  const [editing, setEditing] = useState<Task | undefined>()
  const canEdit = s.members.find((m) => m.id === ME)?.role !== 'menor'

  return (
    <>
      <LargeTitleHeader
        eyebrow={view === 'hoy' ? longDate(TODAY) : undefined}
        title={view === 'hoy' ? 'Hoy' : 'Semana'}
        actions={<>
          <HeaderButton label="Añadir" hidden={{ after: 'tarea' }} onClick={() => setSheet(true)} strong />
        </>}
      />
      <SegmentedControl label="Vista" value={view} onChange={setView} options={[{ value: 'hoy', label: 'Hoy' }, { value: 'semana', label: 'Semana' }]} />
      {view === 'hoy' ? <Today s={s} onEdit={canEdit ? setEditing : undefined} /> : <Week s={s} onEdit={canEdit ? setEditing : undefined} />}
      <NewTaskSheet open={sheet || !!editing} task={editing} onClose={() => { setSheet(false); setEditing(undefined) }} defaultDate={TODAY} />
    </>
  )
}

/** Sin `onEdit` (menores) la tarea solo se puede marcar como hecha.
 * `hideWho`: la lista ya está agrupada por persona y repetir su inicial en cada fila solo añade ruido. */
export function TaskRow({ task, s, hideWho, showDate, onEdit }: { task: Task; s: AppState; hideWho?: boolean; showDate?: boolean; onEdit?: (t: Task) => void }) {
  const who = s.members.find((m) => m.id === task.assigneeId)
  const meta = [showDate && dueLabel(task.date, task.done), task.time, task.durationMin && `${task.durationMin} min`].filter(Boolean).join(' · ')
  const reassign = () => {
    const i = s.members.findIndex((m) => m.id === task.assigneeId)
    void updateTask(task, { assigneeId: s.members[(i + 1) % s.members.length].id })
  }
  return (
    <ListRow
      title={task.title}
      subtitle={meta || undefined}
      checked={task.done}
      onCheck={() => void toggleTask(task)}
      trailing={who && !hideWho && <Avatar initial={who.initial} name={who.name} />}
      onClick={onEdit ? () => onEdit(task) : undefined}
      swipeActions={[
        { label: task.done ? 'Reabrir' : 'Hecho', tone: 'ok', onSelect: () => void toggleTask(task) },
        ...(onEdit ? [{ label: 'Borrar', tone: 'del' as const, onSelect: () => void deleteTask(task) }] : []),
      ]}
      menuItems={onEdit ? [
        { label: 'Editar', icon: 'pencil', onSelect: () => onEdit(task) },
        { label: 'Mover a mañana', icon: 'arrow', onSelect: () => void updateTask(task, { date: addDays(task.date, 1) }) },
        { label: 'Cambiar responsable', icon: 'person', onSelect: reassign },
        { label: 'Borrar', icon: 'trash', danger: true, onSelect: () => void deleteTask(task) },
      ] : undefined}
    />
  )
}

const byTime = (a: Task, b: Task) => (a.time ?? '99').localeCompare(b.time ?? '99')

/** Una comida del día, o un acceso al menú si ese hueco está libre. */
function TodayMeal({ s, slot }: { s: AppState; slot: 'comida' | 'cena' }) {
  const label = slot === 'comida' ? 'Comida' : 'Cena'
  const meal = s.meals.find((m) => m.date === TODAY && m.slot === slot)
  const recipe = meal?.recipeId ? s.recipes.find((r) => r.id === meal.recipeId) : undefined
  const photos = recipe ? photosOf(s, recipe.id) : []
  const photo = photos[photos.length - 1]
  return (
    <section className="gsec" style={areaStyle('menu')} aria-labelledby={`h-${slot}`}>
      <h3 className="ghead" id={`h-${slot}`}>{label}</h3>
      {meal ? (
        <MealCard
          title={meal.title}
          meta={[`${meal.servings} raciones`, recipe && `${recipe.minutes} min`].filter(Boolean).join(' · ')}
          photoUrl={photo && s.photoUrls[photo.id]}
          art={recipe}
          pending={photo?.status === 'local'}
          onClick={() => { if (recipe) openRecipe(recipe.id, 'hoy') }}
        />
      ) : (
        <div className="group"><ListRow title={<span className="accent-text">Planificar {label.toLowerCase()}</span>} link onClick={() => { location.hash = 'menu' }} /></div>
      )}
    </section>
  )
}

/** Avance de mañana: solo aparece si hay algo. */
function Tomorrow({ s, onEdit }: { s: AppState; onEdit?: (t: Task) => void }) {
  const d = addDays(TODAY, 1)
  const meals = s.meals.filter((m) => m.date === d).sort((a, b) => (a.slot === b.slot ? 0 : a.slot === 'comida' ? -1 : 1))
  const events = visibleEvents(s).filter((e) => e.date === d).sort((a, b) => a.start.localeCompare(b.start))
  const tasks = s.tasks.filter((t) => t.date === d && !t.done).sort(byTime)
  if (meals.length + events.length + tasks.length === 0) return null
  return (
    <div className="t-next">
      <GroupedSection header={`Mañana, ${dayLabel(d).toLowerCase()}`} area="hoy">
        {events.map((e) => <ListRow key={e.id} title={e.title} subtitle={`${e.start} – ${e.end}`} leading={<span className="evbar" aria-hidden="true" />} />)}
        {meals.map((m) => <ListRow key={m.id} title={m.title} subtitle={m.slot === 'cena' ? 'Cena' : 'Comida'} leading={<span className="kic"><Icon name="fork" /></span>} link={!!m.recipeId} onClick={m.recipeId ? () => openRecipe(m.recipeId!, 'hoy', m.date) : undefined} />)}
        {tasks.slice(0, 4).map((t) => <TaskRow key={t.id} task={t} s={s} onEdit={onEdit} />)}
        {tasks.length > 4 && <ListRow title={<span className="accent-text">Ver {tasks.length - 4} tareas más</span>} link onClick={() => { location.hash = 'tareas' }} />}
      </GroupedSection>
    </div>
  )
}

function Today({ s, onEdit }: { s: AppState; onEdit?: (t: Task) => void }) {
  const events = visibleEvents(s).filter((e) => e.date === TODAY)
  const tasks = s.tasks.filter((t) => t.date === TODAY).sort(byTime)

  const toBuy = s.shopping.filter((i) => !i.purchased)
  const [eventSheet, setEventSheet] = useState<{ event?: CalendarEvent } | null>(null)

  return (
    <div className="today-grid">
      <div className="t-cena"><TodayMeal s={s} slot="comida" /><TodayMeal s={s} slot="cena" /></div>

      <section className="gsec t-compra" style={areaStyle('compra')} aria-labelledby="h-compra">
        <h3 className="ghead" id="h-compra">Falta comprar</h3>
        <div className="group">
          {toBuy.length > 0 ? (
            <ul className="t-pills" aria-label={`${toBuy.length} artículos por comprar`}>
              {toBuy.slice(0, 8).map((i) => <li key={i.id}>{i.name}</li>)}
              {toBuy.length > 8 && <li className="more">y {toBuy.length - 8} más</li>}
            </ul>
          ) : <p className="t-none">Nada pendiente.</p>}
          <ListRow title={<span className="accent-text">Ver la lista de la compra</span>} link onClick={() => { location.hash = 'compra' }} />
        </div>
      </section>

      <div className="t-main">
        {tasks.length > 0 ? (
          <GroupedSection header="Tareas de hoy" area="tareas">{tasks.map((t) => <TaskRow key={t.id} task={t} s={s} onEdit={onEdit} />)}</GroupedSection>
        ) : <section className="gsec" style={areaStyle('tareas')}><h3 className="ghead">Tareas de hoy</h3><EmptyState text="Nada pendiente para hoy." /></section>}

        <GroupedSection header="Agenda" area="agenda">
          {events.map((e) => {
            const canEdit = e.ownerId === ME
            return (
              <ListRow
                key={e.id}
                title={e.title}
                subtitle={`${e.start} – ${e.end} · ${describeAudience(e.audience, e.ownerId, audienceMembers(s), ME)}`}
                leading={<span className="evbar" aria-hidden="true" />}
                onClick={canEdit ? () => setEventSheet({ event: e }) : undefined}
                menuItems={canEdit ? [
                  { label: 'Editar evento', icon: 'pencil', onSelect: () => setEventSheet({ event: e }) },
                  { label: 'Borrar evento', icon: 'trash', danger: true, onSelect: () => void deleteEvent(e) },
                ] : undefined}
              />
            )
          })}
          <ListRow title={<span className="accent-text">Añadir evento</span>} onClick={() => setEventSheet({})} />
        </GroupedSection>
      </div>

      <Tomorrow s={s} onEdit={onEdit} />
      <EventSheet open={!!eventSheet} event={eventSheet?.event} defaultDate={TODAY} onClose={() => setEventSheet(null)} />
    </div>
  )
}

function Week({ s, onEdit }: { s: AppState; onEdit?: (t: Task) => void }) {
  const week = useWeek()
  return (
    <>
      <WeekNav />
      {week.dates.map((d) => {
        const events = visibleEvents(s).filter((e) => e.date === d).sort((a, b) => a.start.localeCompare(b.start))
        const meals = s.meals.filter((m) => m.date === d).sort((a, b) => (a.slot === b.slot ? 0 : a.slot === 'comida' ? -1 : 1))
        const tasks = s.tasks.filter((t) => t.date === d).sort(byTime)
        const isToday = d === TODAY
        return (
          <GroupedSection key={d} header={`${isToday ? 'Hoy, ' : ''}${dayLabel(d)}`} today={isToday}>
            {events.map((e) => (
              <ListRow key={e.id} title={e.title} subtitle={`${e.start} – ${e.end} · ${describeAudience(e.audience, e.ownerId, audienceMembers(s), ME)}`} leading={<span className="evbar" aria-hidden="true" />} />
            ))}
            {meals.map((m) => (
              <ListRow key={m.id} title={`${m.slot === 'cena' ? 'Cena' : 'Comida'} · ${m.title}`} leading={<span className="kic"><Icon name="fork" /></span>} link={!!m.recipeId} onClick={m.recipeId ? () => openRecipe(m.recipeId!, 'hoy', m.date) : undefined} />
            ))}
            {tasks.map((t) => <TaskRow key={t.id} task={t} s={s} onEdit={onEdit} />)}
            {events.length + meals.length + tasks.length === 0 && <ListRow title="Día libre" subtitle="Sin eventos, tareas ni comidas" />}
          </GroupedSection>
        )
      })}
    </>
  )
}
